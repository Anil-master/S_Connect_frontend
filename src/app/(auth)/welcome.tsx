import { StatusBar } from 'expo-status-bar';
import { CircleAlert, Coffee, CreditCard, Landmark, Shield, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { Tag } from '@/components/Chip';
import { HeroHeader } from '@/components/HeroHeader';
import { Icon } from '@/components/Icon';
import { PhoneForm } from '@/components/PhoneForm';
import { useTheme } from '@/theme/theme';

const APP_NAME = 'Companion';

/** Coral palace skyline along the bottom of the hero. */
function Skyline() {
  const { colors } = useTheme();
  return (
    <Svg width="100%" height={150} viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice">
      <Path
        d="M0 120 V64 H30 V50 Q50 34 70 50 V64 H110 V40 Q140 0 170 40 V64 H210 Q225 50 240 64 H270 V44 Q300 10 330 44 V64 H350 Q375 46 400 64 V120 Z"
        fill={colors.primary}
      />
      <Path
        d="M45 120 V84 Q57 72 69 84 V120 Z M130 120 V80 Q140 68 150 80 V120 Z M285 120 V78 Q300 62 315 78 V120 Z"
        fill={colors.ink}
        opacity={0.45}
      />
      <Rect x="0" y="104" width="400" height="16" fill={colors.primaryPressed} />
    </Svg>
  );
}

/** Small tilted sample card in the hero. */
function FloatCard({
  children,
  rotate,
  style,
}: {
  children: ReactNode;
  rotate: string;
  style: object;
}) {
  const { colors, radii, spacing, shadows } = useTheme();
  return (
    <View
      aria-hidden
      style={[
        {
          position: 'absolute',
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: colors.background,
          borderRadius: radii.card,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          transform: [{ rotate }],
          zIndex: 2,
        },
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Sign in: hero, trust chips and the phone number form. */
export default function Welcome() {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, backgroundColor: colors.background }}
        bounces={false}
      >
        <HeroHeader sun="saffron" rounded={false} footer={<Skyline />}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: radii.md,
                backgroundColor: colors.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon icon={Users} size={26} color="primary" />
            </View>
            <AppText style={{ color: colors.textOnInk, fontSize: 22, fontWeight: '800' }}>
              {APP_NAME}
            </AppText>
          </View>
          <AppText
            variant="display"
            accessibilityRole="header"
            style={{ color: colors.textOnInk, fontSize: 40, lineHeight: 46, maxWidth: 300 }}
          >
            Explore your city with good company
          </AppText>
          <View style={{ height: 115 }} />
          <FloatCard rotate="-3deg" style={{ right: 20, bottom: 168 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: radii.sm,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon icon={Landmark} size={22} tint={colors.textOnAccent} />
            </View>
            <View>
              <AppText variant="strong" style={{ fontWeight: '800' }}>
                Museum walk
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}>
                <View
                  style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }}
                />
                <AppText variant="small" color="success" style={{ fontWeight: '700' }}>
                  Free today
                </AppText>
              </View>
            </View>
          </FloatCard>
          <FloatCard rotate="2deg" style={{ left: 20, bottom: 62, width: 240 }}>
            <Icon icon={Coffee} size={22} color="primary" />
            <AppText variant="strong" style={{ fontWeight: '800' }}>
              Chai at 5?
            </AppText>
          </FloatCard>
        </HeroHeader>

        <View
          style={{
            flex: 1,
            marginTop: -32,
            backgroundColor: colors.background,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            paddingHorizontal: spacing.xl + 4,
            paddingTop: spacing.xl + 8,
            paddingBottom: insets.bottom + spacing.xl,
            gap: spacing.xl + 4,
            maxWidth: 720,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 }}>
            <Tag tone="accent" icon={Shield} label="ID-verified" />
            <Tag tone="accent" icon={CreditCard} label="Pay in app" />
            <Tag tone="accent" icon={CircleAlert} label="SOS on every booking" />
          </View>

          <PhoneForm />

          <View style={{ flex: 1, minHeight: spacing.xl }} />
          <AppText
            variant="small"
            color="textMuted"
            style={{ textAlign: 'center', lineHeight: 20 }}
          >
            Strictly platonic, public meetups. 18+ only.{'\n'}By continuing you agree to the Terms
            and Privacy notice.
          </AppText>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
