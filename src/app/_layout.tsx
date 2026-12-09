import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Platform, View } from "react-native";

import { AuthProvider, useAuth } from "../context/AuthContext";

function RootNavigator() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  // Mengatur notifikasi untuk Android dan iOS
  useEffect(() => {
    if (Platform.OS === "web") return;

    let active = true;

    async function setupNotifications() {
      try {
        const Notifications = await import("expo-notifications");

        if (!active) return;

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
          }),
        });

        console.log("Notification handler berhasil diatur.");
      } catch (error) {
        console.error("Gagal mengatur notification handler:", error);
      }
    }

    setupNotifications();

    return () => {
      active = false;
    };
  }, []);

  // Mengatur autentikasi pengguna
  useEffect(() => {
    if (loading) return;

    const isLoginPage = segments[0] === "login";

    if (!user && !isLoginPage) {
      router.replace("/login");
    } else if (user && isLoginPage) {
      router.replace("/");
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Bengkelin",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="explore"
        options={{
          title: "Tentang Bengkelin",
        }}
      />

      <Stack.Screen
        name="booking"
        options={{
          title: "Booking Servis",
        }}
      />

      <Stack.Screen
        name="login"
        options={{
          title: "Login Bengkelin",
        }}
      />

      <Stack.Screen
        name="notes"
        options={{
          title: "Login Bengkelin",
        }}
      />
      <Stack.Screen
        name="dokumen"
        options={{
          title: "Dokumen Bengkelin",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
