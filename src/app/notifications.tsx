import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import * as Notifications from "expo-notifications";

const SERVICE_REMINDER_ID = "bengkelin-early-service-reminder";
const SERVICE_REMINDER_CHANNEL_ID = "service-reminders";

export default function NotificationsScreen() {
  const [isScheduled, setIsScheduled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadReminderStatus() {
      try {
        const scheduled =
          await Notifications.getAllScheduledNotificationsAsync();
        const obsoleteReminders = scheduled.filter((notification) => {
          const type = notification.content.data?.type;
          return type === "service_reminder" || type === "daily_reminder";
        });

        await Promise.all(
          obsoleteReminders.map((notification) =>
            Notifications.cancelScheduledNotificationAsync(
              notification.identifier,
            ),
          ),
        );

        setIsScheduled(
          scheduled.some(
            (notification) =>
              notification.identifier === SERVICE_REMINDER_ID,
          ),
        );
      } catch (error) {
        console.error("Gagal memeriksa pengingat servis:", error);
        Alert.alert(
          "Gagal Memeriksa Pengingat",
          "Status pengingat servis tidak dapat diperiksa.",
        );
      }
    }

    void loadReminderStatus();
  }, []);

  async function requestNotificationPermission() {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(
        SERVICE_REMINDER_CHANNEL_ID,
        {
          name: "Pengingat Servis Pagi",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#2563EB",
        },
      );
    }

    const currentPermission = await Notifications.getPermissionsAsync();
    let status = currentPermission.status;

    if (status !== "granted") {
      const requestedPermission =
        await Notifications.requestPermissionsAsync();
      status = requestedPermission.status;
    }

    return status === "granted";
  }

  async function enableReminder() {
    if (loading) return;

    try {
      setLoading(true);
      const permissionGranted = await requestNotificationPermission();

      if (!permissionGranted) {
        Alert.alert(
          "Izin Notifikasi Ditolak",
          "Aktifkan izin notifikasi Bengkelin di pengaturan perangkat untuk memakai pengingat.",
        );
        return;
      }

      await Notifications.cancelScheduledNotificationAsync(
        SERVICE_REMINDER_ID,
      );
      await Notifications.scheduleNotificationAsync({
        identifier: SERVICE_REMINDER_ID,
        content: {
          title: "Rencanakan Servis Pagi",
          body: "Ingin servis saat awal bengkel buka? Pilih layanan dan bengkel lebih awal di Bengkelin.",
          sound: "default",
          data: {
            screen: "/",
            type: "early_service_reminder",
          },
          ...(Platform.OS === "android"
            ? { channelId: SERVICE_REMINDER_CHANNEL_ID }
            : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 8,
          minute: 0,
        },
      });

      setIsScheduled(true);
      Alert.alert(
        "Pengingat Diaktifkan",
        "Bengkelin akan mengingatkanmu setiap hari pukul 08.00.",
      );
    } catch (error) {
      console.error("Gagal menjadwalkan pengingat servis:", error);
      Alert.alert(
        "Gagal Mengaktifkan Pengingat",
        error instanceof Error
          ? error.message
          : "Pengingat servis tidak dapat dijadwalkan.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function disableReminder() {
    if (loading) return;

    try {
      setLoading(true);
      await Notifications.cancelScheduledNotificationAsync(
        SERVICE_REMINDER_ID,
      );
      setIsScheduled(false);
      Alert.alert("Pengingat Dinonaktifkan", "Pengingat servis pagi dibatalkan.");
    } catch (error) {
      console.error("Gagal membatalkan pengingat servis:", error);
      Alert.alert(
        "Gagal Membatalkan Pengingat",
        error instanceof Error
          ? error.message
          : "Pengingat servis tidak dapat dibatalkan.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F4F6FA" }}
      contentContainerStyle={{ padding: 20, gap: 15 }}
    >
      <View
        style={{
          padding: 20,
          backgroundColor: "#FFFFFF",
          borderRadius: 16,
          gap: 14,
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "bold", color: "#1E293B" }}>
          Pengingat Servis Pagi
        </Text>

        <Text style={{ color: "#64748B", lineHeight: 21 }}>
          Aktifkan pengingat lokal harian pukul 08.00 untuk merencanakan servis
          lebih awal, sebelum bengkel mulai ramai.
        </Text>

        <Text style={{ color: "#64748B" }}>
          Status: {isScheduled ? "Aktif - setiap hari pukul 08.00" : "Nonaktif"}
        </Text>

        <Pressable
          onPress={isScheduled ? disableReminder : enableReminder}
          disabled={loading}
          style={{
            backgroundColor: isScheduled ? "#DC2626" : "#2563EB",
            padding: 15,
            borderRadius: 10,
            alignItems: "center",
            opacity: loading ? 0.65 : 1,
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
            {loading
              ? "Memproses..."
              : isScheduled
                ? "Matikan Pengingat"
                : "Aktifkan Pengingat 08.00"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
