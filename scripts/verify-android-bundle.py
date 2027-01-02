"""Verify a GymCoach AAB's signature, bundle structure and release version."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import struct
import subprocess
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('bundle', type=Path)
parser.add_argument('--version-code', required=True)
parser.add_argument('--version-name', required=True)
parser.add_argument('--bundletool', type=Path, default=Path('artifacts/signing-check/bundletool.jar'))
args = parser.parse_args()
aab = args.bundle.resolve()
expected_certificate = '79:A7:C4:DA:51:F9:B3:F0:67:69:25:AE:73:48:A4:AF:52:DC:F1:A7:CE:F1:07:8F:AF:03:30:73:ED:41:A2:F2'

def require(condition, message):
    if not condition:
        raise SystemExit(message)

def run(command):
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(f'Verification command failed: {command[0]}\n{result.stdout}\n{result.stderr}')
    return result.stdout.strip()

with zipfile.ZipFile(aab) as archive:
    require('BundleConfig.pb' in archive.namelist(), 'Not an Android App Bundle')
    require('base/manifest/AndroidManifest.xml' in archive.namelist(), 'Missing base manifest')

certificate = run(['keytool', '-printcert', '-jarfile', str(aab)])
match = re.search(r'SHA256:\s*([0-9A-Fa-f:]+)', certificate)
require(match and match.group(1).upper() == expected_certificate, 'AAB signer does not match the verified upload certificate')
require('jar verified' in run(['jarsigner', '-verify', str(aab)]).lower(), 'AAB signature failed verification')
bundletool = ['java', '-jar', str(args.bundletool.resolve())]
run(bundletool + ['validate', f'--bundle={aab}'])

def manifest(xpath):
    return run(bundletool + ['dump', 'manifest', f'--bundle={aab}', '--module=base', f'--xpath={xpath}'])

package = manifest('/manifest/@package')
version_code = manifest('/manifest/@android:versionCode')
version_name = manifest('/manifest/@android:versionName')
require(package == 'com.gaurav19790.gymcoach', 'Unexpected package name')
require(version_code == args.version_code, 'Unexpected Android version code')
require(version_name == args.version_name, 'Unexpected app version name')
with aab.open('rb') as file:
    file_hash = hashlib.file_digest(file, 'sha256').hexdigest()
target_sdk = manifest('/manifest/uses-sdk/@android:targetSdkVersion')
require(int(target_sdk) >= 36, 'Google Play requires Android 16 / API 36 or higher')
native_libraries = []
reflective_constructors = []
with zipfile.ZipFile(aab) as archive:
    mapping_file = 'BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map'
    if mapping_file in archive.namelist():
        names = ('androidx.work.impl.WorkDatabase_Impl',
                 'androidx.work.OverwritingInputMerger',
                 'androidx.work.ArrayCreatingInputMerger')
        blocks = {}
        current = None
        for line in io.TextIOWrapper(archive.open(mapping_file), encoding='utf-8'):
            if line and not line.startswith((' ', '#')) and ' -> ' in line:
                name = line.split(' -> ', 1)[0]
                current = name if name in names else None
                if current:
                    blocks[current] = []
            elif current:
                blocks[current].append(line)
        for name in names:
            if name in blocks:
                require(any(re.search(r'void <init>\(\)', line) for line in blocks[name]),
                        f'Native startup blocker: R8 removed the reflective constructor of {name}')
                reflective_constructors.append(name)
    for name in archive.namelist():
        if not name.endswith('.so') or not any(f'/{abi}/' in name for abi in ('arm64-v8a', 'x86_64')):
            continue
        data = archive.read(name)
        require(data[:6] == b'\x7fELF\x02\x01', f'Unexpected ELF format: {name}')
        offset = struct.unpack_from('<Q', data, 32)[0]
        size, count = struct.unpack_from('<HH', data, 54)
        alignments = [struct.unpack_from('<Q', data, offset + i * size + 48)[0]
                      for i in range(count) if struct.unpack_from('<I', data, offset + i * size)[0] == 1]
        require(alignments and all(value >= 16384 for value in alignments), f'Native library needs 16KB alignment: {name}')
        native_libraries.append(name)
config = json.loads(run(bundletool + ['dump', 'config', f'--bundle={aab}']))
require(config.get('optimizations', {}).get('uncompressNativeLibraries', {}).get('alignment') == 'PAGE_ALIGNMENT_16K', 'Bundle must request 16KB native library packaging')
report = {
    'file': str(aab),
    'size_bytes': aab.stat().st_size,
    'sha256_file': file_hash,
    'android_package': package,
    'version_code': version_code,
    'version_name': version_name,
    'target_sdk': target_sdk,
    'native_64bit_libraries_checked': len(native_libraries),
    'native_16kb_elf_alignment_passed': True,
    'native_packaging_alignment': 'PAGE_ALIGNMENT_16K',
    'reflective_no_arg_constructors_checked': reflective_constructors,
    'signer_sha256': expected_certificate,
    'signature_verified': True,
    'bundletool_validation_passed': True,
    'upload_certificate_match': 'Matches the user-confirmed Play Console Upload key certificate',
    'play_store_upload_performed': False,
    'note': 'Release candidate. Signature and version checks do not replace real-device testing or production service/store setup.',
}
aab.with_suffix('.verification.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
