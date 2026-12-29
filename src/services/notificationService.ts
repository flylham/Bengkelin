import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export async function registerForPushNotificationsAsync() {
  // Push notification harus diuji di perangkat fisik.
  if (!Device.isDevice) {
    throw new Error("Push notification membutuhkan perangkat fisik.");
  }

  // Membuat channel khusus Android.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("booking-updates", {
      name: "Informasi Booking",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563EB",
    });
  }

  // Memeriksa izin notifikasi.
  const currentPermission = await Notifications.getPermissionsAsync();

  let finalStatus = currentPermission.status;

  // Meminta izin jika belum diberikan.
  if (finalStatus !== "granted") {
    const requestedPermission = await Notifications.requestPermissionsAsync();

    finalStatus = requestedPermission.status;
  }

  if (finalStatus !== "granted") {
    throw new Error("Izin notifikasi tidak diberikan.");
  }

  // Mengambil project ID dari konfigurasi Expo.
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) {
    throw new Error("Project ID EAS belum dikonfigurasi.");
  }

  // Mengambil token push Expo.
  const token = await Notifications.getExpoPushTokenAsync({
    projectId,
  });

  return token.data;
}
