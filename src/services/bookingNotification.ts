import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const BOOKING_NOTIFICATION_ID = "bengkelin-booking-pending";

const CHANNEL_ID = "booking-status";

// Meminta izin notifikasi
async function requestPermission() {
  const currentPermission = await Notifications.getPermissionsAsync();

  let status = currentPermission.status;

  if (status !== "granted") {
    const permission = await Notifications.requestPermissionsAsync();

    status = permission.status;
  }

  return status === "granted";
}

// Membuat channel Android
async function createBookingChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Status Booking",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563EB",
    });
  }
}

// Menampilkan notifikasi booking menunggu
export async function showPendingBookingNotification() {
  try {
    const allowed = await requestPermission();

    if (!allowed) {
      console.log("Izin notifikasi ditolak.");
      return;
    }

    await createBookingChannel();

    // Mencegah notifikasi terjadwal lama menumpuk
    await Notifications.cancelScheduledNotificationAsync(
      BOOKING_NOTIFICATION_ID,
    );

    // Membuat notifikasi baru
    await Notifications.scheduleNotificationAsync({
      identifier: BOOKING_NOTIFICATION_ID,

      content: {
        title: "Booking Menunggu Konfirmasi",
        body: "Booking servis kamu sedang menunggu konfirmasi bengkel.",

        sound: "default",

        data: {
          type: "booking_pending",
          screen: "/booking",
        },

        ...(Platform.OS === "android" ? { channelId: CHANNEL_ID } : {}),
      },

      trigger: null,
    });

    console.log("Notifikasi booking berhasil ditampilkan.");
  } catch (error) {
    console.error("Gagal menampilkan notifikasi booking:", error);
  }
}

// Membatalkan notifikasi booking
export async function cancelPendingBookingNotification() {
  try {
    // Batalkan notifikasi yang masih terjadwal
    await Notifications.cancelScheduledNotificationAsync(
      BOOKING_NOTIFICATION_ID,
    );

    // Hapus notifikasi yang sudah muncul di panel HP
    await Notifications.dismissNotificationAsync(BOOKING_NOTIFICATION_ID);

    console.log("Notifikasi berhasil dinonaktifkan.");
  } catch (error) {
    console.error("Gagal menonaktifkan notifikasi:", error);
  }
}
