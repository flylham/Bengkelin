import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import * as Notifications from "expo-notifications";

export default function NotificationsScreen() {
  const [notificationId, setNotificationId] = useState<string | null>(null);

  // Notifikasi langsung.
  async function sendInstantNotification() {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Bengkelin",
          body: "Selamat datang di Bengkelin!",
          sound: "default",
          data: {
            screen: "/",
            type: "welcome",
          },
        },
        trigger: null,
      });

      Alert.alert("Berhasil", "Notifikasi langsung dikirim.");
    } catch (error: any) {
      Alert.alert("Gagal", error.message);
    }
  }

  // Notifikasi tertunda 10 detik.
  async function scheduleNotification() {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Pengingat Servis Bengkelin",
          body: "Jangan lupa melakukan servis kendaraan!",
          sound: "default",
          data: {
            screen: "/booking",
            type: "service_reminder",
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 10,
          repeats: false,
        },
      });

      setNotificationId(id);

      Alert.alert("Berhasil", "Pengingat dijadwalkan 10 detik lagi.");
    } catch (error: any) {
      Alert.alert("Gagal", error.message);
    }
  }

  // Pengingat harian pukul 08.00.
  async function scheduleDailyNotification() {
    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "Waktunya Servis Kendaraan!",
          body: "Periksa jadwal servis kendaraanmu di Bengkelin.",
          sound: "default",
          data: {
            screen: "/",
            type: "daily_reminder",
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 8,
          minute: 0,
        },
      });

      setNotificationId(id);

      Alert.alert("Berhasil", "Pengingat harian pukul 08.00 berhasil dibuat.");
    } catch (error: any) {
      Alert.alert("Gagal", error.message);
    }
  }

  // Membatalkan notifikasi berdasarkan ID.
  async function cancelNotification() {
    if (!notificationId) {
      Alert.alert("Informasi", "Belum ada notifikasi terjadwal.");
      return;
    }

    await Notifications.cancelScheduledNotificationAsync(notificationId);

    setNotificationId(null);

    Alert.alert("Berhasil", "Notifikasi terjadwal berhasil dibatalkan.");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F4F6FA" }}
      contentContainerStyle={{ padding: 20, gap: 15 }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold" }}>
        Notifikasi Bengkelin
      </Text>

      <Text style={{ color: "#666" }}>
        Kelola pemberitahuan dan pengingat servis kendaraan.
      </Text>

      <Pressable
        onPress={sendInstantNotification}
        style={buttonStyle("#2563EB")}
      >
        <Text style={buttonText}>Kirim Notifikasi Sekarang</Text>
      </Pressable>

      <Pressable onPress={scheduleNotification} style={buttonStyle("#0891B2")}>
        <Text style={buttonText}>Jadwalkan Notifikasi 10 Detik</Text>
      </Pressable>

      <Pressable
        onPress={scheduleDailyNotification}
        style={buttonStyle("#7C3AED")}
      >
        <Text style={buttonText}>Pengingat Harian Jam 08.00</Text>
      </Pressable>

      <Pressable onPress={cancelNotification} style={buttonStyle("#DC2626")}>
        <Text style={buttonText}>Batalkan Notifikasi Terjadwal</Text>
      </Pressable>

      <View
        style={{
          padding: 15,
          backgroundColor: "white",
          borderRadius: 10,
        }}
      >
        <Text style={{ fontWeight: "bold" }}>Status Notifikasi</Text>

        <Text style={{ marginTop: 8, color: "#666" }}>
          {notificationId
            ? "Terdapat notifikasi terjadwal."
            : "Tidak ada ID notifikasi yang sedang disimpan."}
        </Text>

        {notificationId ? (
          <Text selectable style={{ fontSize: 11, marginTop: 8 }}>
            ID: {notificationId}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

function buttonStyle(backgroundColor: string) {
  return {
    backgroundColor,
    padding: 16,
    borderRadius: 10,
    alignItems: "center" as const,
  };
}

const buttonText = {
  color: "#FFFFFF",
  fontWeight: "bold" as const,
};
