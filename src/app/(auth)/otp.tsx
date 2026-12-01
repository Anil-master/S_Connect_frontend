import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { fetchDevOtp, useSendOtp, useVerifyOtp } from '@/api/hooks';
import { useSession } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { OtpInput } from '@/components/OtpInput';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { SHOW_DEV_TOOLS } from '@/lib/config';
import { useTheme } from '@/theme/theme';

const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const { spacing } = useTheme();
  const { signIn } = useSession();
  const verify = useVerifyOtp();
  const resend = useSendOtp();
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const submit = async (value = code) => {
    if (value.length !== 6 || verify.isPending) return;
    try {
      const tokens = await verify.mutateAsync({ phone, code: value });
      // Navigation follows from the session change (root index decides where to go).
      await signIn(tokens, phone);
    } catch {
      setCode(''); // error toast already shown
    }
  };

  const onChange = (value: string) => {
    setCode(value);
    if (value.length === 6) void submit(value);
  };

  const doResend = async () => {
    await resend.mutateAsync(phone);
    setSecondsLeft(RESEND_SECONDS);
    setCode('');
    toast.success('A new code is on its way');
  };

  const fillDevOtp = async () => {
    setFilling(true);
    try {
      const { code: devCode } = await fetchDevOtp(phone);
      onChange(devCode);
    } catch (e) {
      toast.fromError(e);
    } finally {
      setFilling(false);
    }
  };

  return (
    <Screen
      edges={['bottom']}
      footer={
        <Button
          title="Verify and sign in"
          disabled={code.length !== 6}
          loading={verify.isPending}
          onPress={() => submit()}
        />
      }
    >
      <View style={{ gap: spacing.xs }}>
        <AppText variant="display" accessibilityRole="header">
          Enter the code
        </AppText>
        <AppText color="textSecondary">Sent by SMS to {phone}. It is valid for 5 minutes.</AppText>
      </View>
      <OtpInput value={code} onChange={onChange} autoFocus />
      {secondsLeft > 0 ? (
        <AppText color="textMuted" accessibilityLiveRegion="polite">
          Resend code in {secondsLeft} s
        </AppText>
      ) : (
        <Button
          title="Resend code"
          variant="ghost"
          loading={resend.isPending}
          onPress={doResend}
          style={{ alignSelf: 'flex-start' }}
        />
      )}
      {SHOW_DEV_TOOLS ? (
        <Button
          title="Dev: fill dev OTP"
          variant="dev"
          compact
          loading={filling}
          onPress={fillDevOtp}
          style={{ alignSelf: 'flex-start' }}
        />
      ) : null}
    </Screen>
  );
}
