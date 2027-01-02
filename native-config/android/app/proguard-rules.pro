# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# @generated begin expo-build-properties - expo prebuild (DO NOT MODIFY)
# WorkManager/Room instantiate these entry points through reflection.
# AGP 9 / R8 full mode can remove no-arg constructors under older consumer rules.
-keep class androidx.work.impl.WorkDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.OverwritingInputMerger { public <init>(); }
-keep class androidx.work.ArrayCreatingInputMerger { public <init>(); }
# MediaPipe Graph initializes Flogger using stack-based caller discovery.
# Keep these classes/methods to prevent release-only ExceptionInInitializerError.
-keep class com.google.common.flogger.** { *; }
-keepattributes SourceFile,LineNumberTable,EnclosingMethod,InnerClasses

# @generated end expo-build-properties
# Google UMP consent forms
-keep class com.google.android.gms.internal.consent_sdk.** { *; }
