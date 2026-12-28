import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import { useThemeMode } from '@/contexts/theme-context';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

/** Ícone e espaçamentos da aba; a altura do rótulo acompanha a fonte do sistema. */
const TAB_BAR_BASE_HEIGHT = 48;
const TAB_LABEL_LINE_HEIGHT = 16;

export default function TabLayout() {
  const { resolved } = useThemeMode();
  const router = useRouter();
  const palette = Colors[resolved];
  const insets = useSafeAreaInsets();
  const { fontScale, headerTitleSize } = useResponsiveLayout();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.background },
        headerTitleStyle: { color: palette.text, fontSize: headerTitleSize },
        headerTintColor: palette.text,
        tabBarActiveTintColor: palette.tabIconSelected,
        tabBarInactiveTintColor: palette.tabIconDefault,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: TAB_BAR_BASE_HEIGHT + TAB_LABEL_LINE_HEIGHT * fontScale + insets.bottom,
          backgroundColor: palette.surfaceContainer,
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarItemStyle: styles.tabItem,
        tabBarLabelStyle: styles.tabLabel,
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: palette.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Checklists',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color} size={size} />,
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/purchases')}
                accessibilityRole="button"
                accessibilityLabel="Abrir histórico de compras"
                style={styles.headerAction}>
                <Ionicons name="receipt-outline" size={22} color={palette.text} />
              </Pressable>
              <Pressable
                onPress={() => router.push('/config')}
                accessibilityRole="button"
                accessibilityLabel="Abrir configurações"
                style={styles.headerAction}>
                <Ionicons name="settings-outline" size={22} color={palette.text} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="nova"
        options={{
          title: 'Nova',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 12,
    lineHeight: TAB_LABEL_LINE_HEIGHT,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerAction: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
