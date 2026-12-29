import { useState } from "react";

import { Alert, Pressable, Text, View } from "react-native";

import {
    cancelPendingBookingNotification,
    showPendingBookingNotification,
} from "../services/bookingNotification";

import { router } from "expo-router";

export default function BookingReminderScreen() {
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(false);

  async function activateNotification() {
    if (loading) return;

    setLoading(true);

    try {
      await showPendingBookingNotification();

      setActive(true);

      Alert.alert("Berhasil", "Notifikasi booking telah dijadwalkan.");
    } catch (error) {
      Alert.alert("Gagal", "Tidak dapat membuat notifikasi.");
    } finally {
      setLoading(false);
    }
  }

  async function deactivateNotification() {
    if (loading) return;

    setLoading(true);

    try {
      await cancelPendingBookingNotification();

      setActive(false);

      Alert.alert("Berhasil", "Notifikasi booking telah dibatalkan.");
    } catch (error) {
      Alert.alert("Gagal", "Tidak dapat membatalkan notifikasi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View
      style={{
        flex: 1,
        padding: 24,
        justifyContent: "center",
        backgroundColor: "#F8FAFC",
      }}
    >
      <Text
        style={{
          fontSize: 25,
          fontWeight: "bold",
          color: "#1E293B",
          marginBottom: 12,
        }}
      >
        Pengingat Booking
      </Text>

      <Text
        style={{
          fontSize: 15,
          color: "#64748B",
          marginBottom: 25,
        }}
      >
        Aktifkan notifikasi untuk mendapatkan informasi booking yang masih
        menunggu konfirmasi bengkel.
      </Text>

      <View
        style={{
          backgroundColor: "white",
          padding: 18,
          borderRadius: 12,
          marginBottom: 20,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: "bold" }}>
          Status Notifikasi
        </Text>

        <Text
          style={{
            marginTop: 8,
            color: active ? "green" : "red",
            fontWeight: "bold",
          }}
        >
          {active ? "Aktif" : "Nonaktif"}
        </Text>
      </View>

      <Pressable
        onPress={activateNotification}
        disabled={loading}
        style={{
          backgroundColor: "#2563EB",
          padding: 16,
          borderRadius: 10,
          marginBottom: 12,
          opacity: loading ? 0.6 : 1,
        }}
      >
        <Text
          style={{
            color: "white",
            textAlign: "center",
            fontWeight: "bold",
          }}
        >
          {loading ? "Memproses..." : "Aktifkan Notifikasi"}
        </Text>
      </Pressable>

      <Pressable
        onPress={deactivateNotification}
        disabled={loading}
        style={{
          backgroundColor: "#DC2626",
          padding: 16,
          borderRadius: 10,
          marginBottom: 12,
          opacity: loading ? 0.6 : 1,
        }}
      >
        <Text
          style={{
            color: "white",
            textAlign: "center",
            fontWeight: "bold",
          }}
        >
          Nonaktifkan Notifikasi
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.back()}
        style={{
          padding: 14,
        }}
      >
        <Text
          style={{
            textAlign: "center",
            color: "#2563EB",
          }}
        >
          Kembali
        </Text>
      </Pressable>
    </View>
  );
}
