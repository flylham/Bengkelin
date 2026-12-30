import { Stack, useRouter, useSegments } from "expo-router";

import { useEffect, useRef } from "react";

import { ActivityIndicator, Platform, View } from "react-native";

import * as Notifications from "expo-notifications";

import { AuthProvider, useAuth } from "../context/AuthContext";

// Mengatur tampilan notifikasi ketika aplikasi terbuka.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function RootNavigator() {
  const { user, loading } = useAuth();

  const router = useRouter();
  const segments = useSegments();

  const lastResponseId = useRef<string | null>(null);

  // Fungsi mengarahkan pengguna berdasarkan payload.
  function routeToNotification(data: Record<string, any> = {}) {
    const screen = data.screen;

    // Daftar halaman yang diizinkan.
    const allowedRoutes = ["/", "/booking", "/notifications"];

    const destination =
      typeof screen === "string" && allowedRoutes.includes(screen)
        ? screen
        : "/";

    console.log("Notification payload:", data);
    console.log("Notification destination:", destination);

    // Pastikan pengguna sudah login sebelum membuka halaman.
    if (!user) {
      router.replace("/login");
      return;
    }

    router.push(destination as any);
  }

  // Menangani lifecycle notifikasi.
  useEffect(() => {
    if (Platform.OS === "web") return;

    let active = true;

    // Listener ketika notifikasi diterima saat aplikasi terbuka.
    const receivedListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log(
          "Notifikasi diterima:",
          notification.request.content.data ?? {},
        );
      },
    );

    // Listener ketika pengguna mengetuk notifikasi.
    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const responseId = response.notification.request.identifier;

        if (lastResponseId.current === responseId) {
          return;
        }

        lastResponseId.current = responseId;

        const data = response.notification.request.content.data ?? {};

        routeToNotification(data);
      });

    // Menangani notifikasi ketika aplikasi dibuka dari keadaan mati.
    async function checkLastNotification() {
      try {
        const response = await Notifications.getLastNotificationResponseAsync();

        if (!active || !response) return;

        const responseId = response.notification.request.identifier;

        if (lastResponseId.current === responseId) {
          return;
        }

        lastResponseId.current = responseId;

        const data = response.notification.request.content.data ?? {};

        routeToNotification(data);
      } catch (error) {
        console.error("Gagal membaca notifikasi terakhir:", error);
      }
    }

    checkLastNotification();

    return () => {
      active = false;

      receivedListener.remove();
      responseListener.remove();
    };
  }, [user]);

  // Proteksi halaman berdasarkan status login.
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
        name="vehicle-details"
        options={{
          title: "Data Kendaraan",
        }}
      />

      <Stack.Screen
        name="workshops"
        options={{
          title: "Bengkel di Malang",
        }}
      />

      <Stack.Screen
        name="login"
        options={{
          title: "Login Bengkelin",
        }}
      />

      <Stack.Screen
        name="notifications"
        options={{
          title: "Notifikasi Bengkelin",
        }}
      />

      <Stack.Screen
        name="bookingreminder"
        options={{
          title: "Reminder Bengkelin",
        }}
      />

      <Stack.Screen
        name="notes"
        options={{
          title: "Catatan",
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
