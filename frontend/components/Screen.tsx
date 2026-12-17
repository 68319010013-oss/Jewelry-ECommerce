import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';

export const colors = {
  ink: '#231B16',
  muted: '#7E6F64',
  gold: '#B88943',
  goldSoft: '#F6EFE2',
  goldBorder: '#E5D3B3',
  cream: '#FAF6F0',
  surface: '#FFFFFF',
  line: '#EAE0D3',
  red: '#B53D3D',
  redSoft: '#FCEAEA',
  green: '#2A7B57',
  greenSoft: '#E8F5EE',
  blue: '#2D5BA6',
  blueSoft: '#EAF1FC',
  amber: '#B46914',
  amberSoft: '#FDF3E4'
};

export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  noPadding = false,
  bottomBar
}: {
  children: React.ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  noPadding?: boolean;
  bottomBar?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={s.safe} edges={['left', 'right', 'bottom']}>
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[s.content, noPadding && { padding: 0 }, bottomBar ? { paddingBottom: 96 } : null]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[s.content, { flex: 1 }, noPadding && { padding: 0 }]}>{children}</View>
      )}
      {bottomBar}
    </SafeAreaView>
  );
}

export function Heading({ children, sub }: { children: string; sub?: string }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.heading}>{children}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Badge({
  label,
  tone = 'gold'
}: {
  label: string;
  tone?: 'gold' | 'green' | 'red' | 'blue' | 'amber' | 'neutral';
}) {
  const palette = {
    gold: { bg: colors.goldSoft, fg: colors.gold },
    green: { bg: colors.greenSoft, fg: colors.green },
    red: { bg: colors.redSoft, fg: colors.red },
    blue: { bg: colors.blueSoft, fg: colors.blue },
    amber: { bg: colors.amberSoft, fg: colors.amber },
    neutral: { bg: '#EFE9E0', fg: colors.muted }
  }[tone];

  return (
    <View style={[s.badge, { backgroundColor: palette.bg }]}>
      <Text style={[s.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon = 'sparkles-outline',
  title,
  sub,
  action
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIconWrap}>
        <Ionicons name={icon} size={30} color={colors.gold} />
      </View>
      <Text style={s.emptyTitle}>{title}</Text>
      {sub ? <Text style={s.emptySub}>{sub}</Text> : null}
      {action ? <View style={{ marginTop: 14, width: '100%' }}>{action}</View> : null}
    </View>
  );
}

export function BottomNav({
  cartCount = 0,
  isAdmin = false,
  isLoggedIn = false
}: {
  cartCount?: number;
  isAdmin?: boolean;
  isLoggedIn?: boolean;
}) {
  const path = usePathname();
  const tabs: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; route: any; badge?: number }[] = [
    { key: '/', label: 'ร้านค้า', icon: 'diamond-outline', route: '/' },
    { key: '/cart', label: 'ตะกร้า', icon: 'bag-handle-outline', route: '/cart', badge: cartCount },
    { key: '/orders', label: 'คำสั่งซื้อ', icon: 'receipt-outline', route: '/orders' },
    isAdmin
      ? { key: '/admin', label: 'จัดการร้าน', icon: 'shield-checkmark-outline', route: '/admin' }
      : {
          key: isLoggedIn ? '/orders-acc' : '/login',
          label: isLoggedIn ? 'โปรไฟล์' : 'เข้าสู่ระบบ',
          icon: 'person-outline',
          route: isLoggedIn ? '/orders' : '/login'
        }
  ];

  return (
    <View style={s.bottomNav}>
      {tabs.map((t) => {
        const active = path === t.route;
        return (
          <TouchableOpacity
            key={t.key}
            style={s.navItem}
            onPress={() => {
              if (path !== t.route) router.push(t.route);
            }}
          >
            <View style={{ position: 'relative' }}>
              <Ionicons name={t.icon} size={22} color={active ? colors.gold : colors.muted} />
              {t.badge && t.badge > 0 ? (
                <View style={s.navBadge}>
                  <Text style={s.navBadgeText}>{t.badge > 99 ? '99+' : t.badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[s.navLabel, active && { color: colors.gold, fontWeight: '700' }]}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function Message({ children }: { children: string }) {
  return <Text style={s.message}>{children}</Text>;
}

export function Loading({ label = 'กำลังโหลด...' }: { label?: string }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <ActivityIndicator color={colors.gold} size="large" />
      <Text style={{ color: colors.muted, fontSize: 13, marginTop: 10 }}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 18, paddingBottom: 40 },
  heading: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 19 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: '#2B2018',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    marginVertical: 10
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  emptySub: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 8
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  navBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4
  },
  navBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  message: { color: colors.red, marginVertical: 10 }
});
