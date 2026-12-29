import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import * as Clipboard from "expo-clipboard";

import { registerForPushNotificationsAsync } from "../services/notificationService";

export default function PushScreen() {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);

  async function registerToken() {
    try {
      setLoading(true);

      const result = await registerForPushNotificationsAsync();

      setToken(result);

      Alert.alert("Berhasil", "Push token berhasil didapatkan.");
    } catch (error: any) {
      Alert.alert("Gagal", error.message ?? "Gagal mendapatkan token.");
    } finally {
      setLoading(false);
    }
  }

  async function copyToken() {
    if (!token) return;

    await Clipboard.setStringAsync(token);

    Alert.alert("Berhasil", "Token berhasil disalin.");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#F4F6FA" }}
      contentContainerStyle={{ padding: 20 }}
    >
      <View
        style={{
          backgroundColor: "#FFFFFF",
          padding: 20,
          borderRadius: 16,
          gap: 16,
        }}
      >
        <Text style={{ fontSize: 23, fontWeight: "bold" }}>
          Push Notification
        </Text>

        <Text style={{ color: "#666" }}>
          Daftarkan perangkat untuk menerima pemberitahuan dari Bengkelin.
        </Text>

        <Pressable
          onPress={registerToken}
          disabled={loading}
          style={{
            backgroundColor: "#2563EB",
            padding: 15,
            borderRadius: 10,
            alignItems: "center",
          }}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={{ color: "white", fontWeight: "bold" }}>
              Daftarkan Push Token
            </Text>
          )}
        </Pressable>

        {token ? (
          <>
            <Text style={{ fontWeight: "bold" }}>ExponentPushToken:</Text>

            <View
              style={{
                backgroundColor: "#F1F5F9",
                padding: 12,
                borderRadius: 8,
              }}
            >
              <Text selectable style={{ fontSize: 12 }}>
                {token}
              </Text>
            </View>

            <Pressable
              onPress={copyToken}
              style={{
                backgroundColor: "#16A34A",
                padding: 14,
                borderRadius: 10,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "white", fontWeight: "bold" }}>
                Salin Token
              </Text>
            </Pressable>
          </>
        ) : (
          <Text style={{ color: "#777" }}>
            Belum ada token yang didaftarkan.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
