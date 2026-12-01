import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { useSendOtp } from '@/api/hooks';
import { useTheme } from '@/theme/theme';

import { Button } from './Button';
import { TextField } from './TextField';

const schema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter your 10-digit Indian mobile number')),
});
type Form = z.input<typeof schema>;

/** Indian mobile number + "Get OTP": sends the code and opens the OTP screen. */
export function PhoneForm({ autoFocus }: { autoFocus?: boolean }) {
  const { spacing } = useTheme();
  const sendOtp = useSendOtp();
  const form = useForm<Form, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { phone: '' },
  });

  const submit = form.handleSubmit(async ({ phone }) => {
    const e164 = `+91${phone}`;
    await sendOtp.mutateAsync(e164);
    router.push({ pathname: '/otp', params: { phone: e164 } });
  });

  return (
    <View style={{ gap: spacing.lg + 4 }}>
      <Controller
        control={form.control}
        name="phone"
        render={({ field, fieldState }) => (
          <TextField
            label="Your mobile number"
            prefix="+91"
            placeholder="98765 43210"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            autoFocus={autoFocus}
            maxLength={14}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={() => void submit()}
            error={fieldState.error?.message}
            style={{ fontSize: 20, lineHeight: 26, fontWeight: '600' }}
          />
        )}
      />
      <Button title="Get OTP" iconRight={ArrowRight} loading={sendOtp.isPending} onPress={submit} />
    </View>
  );
}
