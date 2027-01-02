import { useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useSession } from '../../account/account-context';
import { useMembership } from '../membership-provider';
import { manageStoreSubscription, restoreStorePurchases } from '../store-billing';
import { RELEASE_FEATURES } from '../../../config/release-features';
import { useTheme } from '../../../shared/ui/theme';
import MembershipOffer from './membership-offer';

export default function ProfileMembership({ name }: { name: string }) {
  const { ui, colors } = useTheme();
  const { session, setDemo } = useSession();
  const { status, refresh } = useMembership();
  const [offer, setOffer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);
  const run = async (action: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setMessage('');
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Please try again.'); }
    finally { inFlight.current = false; setBusy(false); }
  };
  return <View style={[ui.card, { marginTop: 18, gap: 12 }]}>
    <MembershipOffer visible={offer} name={name} onClose={() => setOffer(false)} onAccount={() => { setOffer(false); setDemo(false); }} />
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <Feather name="star" size={22} color={colors.green} />
      <Text style={[ui.body, { fontSize: 18, fontWeight: '800', flex: 1 }]}>Your membership</Text>
      <Text style={[ui.caption, { color: colors.green }]}>{status === 'tester' ? 'Tester access' : status === 'paid' ? 'Coach Plus' : status === 'free' ? 'Free' : 'Checking…'}</Text>
    </View>
    <Text style={ui.caption}>{status === 'tester' ? 'Premium tools and ad-free testing are enabled for this Firebase test account. This is not a paid subscription.' : status === 'paid' ? 'Your ad-free membership is active.' : 'Track workouts and meals free. Choose Coach Plus for an ad-free experience.'}</Text>
    {!session ? <Pressable accessibilityRole="button" style={ui.button} onPress={() => setDemo(false)}><Text style={ui.buttonText}>Sign in to choose a plan</Text></Pressable>
      : status === 'tester' ? <Text style={ui.caption}>Tester access is managed by the app owner in Firebase. AI availability and spending limits still apply.</Text>
      : Platform.OS === 'web' ? <Text style={ui.caption}>Choose a plan or restore purchases in the Android app.</Text>
      : <>
        {(status === 'paid' || RELEASE_FEATURES.newPurchases) && <Pressable accessibilityRole="button" disabled={busy} style={[ui.button, { opacity: busy ? 0.5 : 1 }]} onPress={() => status === 'paid' ? void run(() => manageStoreSubscription(session.user.id)) : setOffer(true)}>
          <Text style={ui.buttonText}>{status === 'paid' ? 'Manage subscription' : 'Choose a membership plan'}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" disabled={busy} style={[ui.secondary, { minHeight: 48, justifyContent: 'center', opacity: busy ? 0.5 : 1 }]} onPress={() => void run(async () => {
          const restored = await restoreStorePurchases(session.user.id);
          await refresh();
          setMessage(restored.active ? 'Your membership has been restored.' : 'No active subscription found. Check your Google Play account.');
        })}><Text style={ui.secondaryText}>{busy ? 'Working…' : 'Restore purchases'}</Text></Pressable>
        <Text style={ui.caption}>On a new device, use the same GymCoach and Google Play accounts.</Text>
      </>}
    {message ? <Text accessibilityRole="alert" style={ui.message}>{message}</Text> : null}
  </View>;
}
