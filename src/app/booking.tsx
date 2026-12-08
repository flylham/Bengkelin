import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import * as Location from "expo-location";
import * as Notifications from "expo-notifications";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { styles } from "../styles";

export default function BookingScreen() {
  // Mengambil data layanan dan kendaraan
  const params = useLocalSearchParams<{
    serviceId?: string;
    service?: string;
    category?: string;
    price?: string;
    duration?: string;
    vehicleMake?: string;
  }>();

  const { user } = useAuth();

  // Status booking
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Data lokasi GPS
  const [userLocation, setUserLocation] =
    useState<Location.LocationObject | null>(null);

  const [locationLoading, setLocationLoading] = useState(true);

  const price = Number(params.price ?? 0);

  // Mengambil izin notifikasi browser
  async function requestWebNotificationPermission() {
    if (Platform.OS !== "web") return null;

    if (typeof window === "undefined" || !("Notification" in window)) {
      console.log("Browser tidak mendukung Web Notifications API.");
      return null;
    }

    try {
      let permission = Notification.permission;

      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      console.log("Status izin notifikasi browser:", permission);

      return permission;
    } catch (error) {
      console.error("Gagal meminta izin notifikasi browser:", error);
      return null;
    }
  }

  // Mengambil lokasi GPS
  const getUserLocation = async () => {
    try {
      setLocationLoading(true);

      const permission = await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Izin Lokasi Ditolak",
          "Izinkan akses lokasi agar lokasi booking dapat disimpan.",
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setUserLocation(location);

      console.log("Lokasi pengguna:", location.coords);
    } catch (error: any) {
      console.error("Gagal mengambil lokasi:", error);

      Alert.alert(
        "Gagal Mengambil Lokasi",
        error.message ?? "Periksa GPS dan koneksi perangkat.",
      );
    } finally {
      setLocationLoading(false);
    }
  };

  useEffect(() => {
    getUserLocation();
  }, []);

  // Mengirim notifikasi sesuai platform
  async function sendBookingNotification() {
    // NOTIFIKASI WEB
    if (Platform.OS === "web") {
      if (typeof window === "undefined" || !("Notification" in window)) {
        console.log("Browser tidak mendukung notifikasi.");
        return;
      }

      if (Notification.permission !== "granted") {
        console.log("Izin notifikasi browser belum diberikan.");
        return;
      }

      try {
        new Notification("Booking Berhasil!", {
          body: `Booking layanan ${params.service ?? "servis"} berhasil dibuat. Silakan tunggu konfirmasi dari bengkel.`,
          icon: "/favicon.png",
        });

        console.log("Notifikasi Web berhasil ditampilkan.");
      } catch (error) {
        console.error("Gagal menampilkan notifikasi Web:", error);
      }

      return;
    }

    // NOTIFIKASI ANDROID DAN IOS
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("booking", {
          name: "Notifikasi Booking",
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          sound: "default",
        });
      }

      const currentPermission = await Notifications.getPermissionsAsync();

      let finalStatus = currentPermission.status;

      if (finalStatus !== "granted") {
        const requestedPermission =
          await Notifications.requestPermissionsAsync();

        finalStatus = requestedPermission.status;
      }

      if (finalStatus !== "granted") {
        console.log("Izin notifikasi tidak diberikan.");
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Booking Berhasil!",
          body: `Booking layanan ${params.service ?? "servis"} berhasil dibuat. Silakan tunggu konfirmasi dari bengkel.`,
          sound: "default",
          data: {
            type: "booking_success",
          },
        },
        trigger: null,
      });

      console.log("Notifikasi native berhasil dikirim.");
    } catch (error) {
      console.error("Gagal mengirim notifikasi native:", error);
    }
  }

  // Menyimpan booking ke Supabase
  async function confirmBooking() {
    if (!user) {
      Alert.alert("Login Diperlukan", "Silakan login terlebih dahulu.");
      return;
    }

    if (!params.serviceId || !Number.isFinite(Number(params.serviceId))) {
      Alert.alert(
        "Data Layanan Tidak Valid",
        "Silakan kembali dan pilih layanan lagi.",
      );
      return;
    }

    if (!userLocation) {
      Alert.alert(
        "Lokasi Belum Tersedia",
        "Tunggu sampai lokasi GPS berhasil didapatkan.",
      );
      return;
    }

    if (!params.service || !params.category || !params.duration) {
      Alert.alert(
        "Data Booking Tidak Lengkap",
        "Silakan kembali dan pilih layanan lagi.",
      );
      return;
    }

    try {
      setSaving(true);

      // Meminta izin browser sebelum menyimpan booking.
      // Permintaan izin harus dilakukan dari interaksi tombol pengguna.
      if (Platform.OS === "web") {
        await requestWebNotificationPermission();
      }

      const { error } = await supabase.from("bookings").insert({
        user_id: user.id,
        service_id: Number(params.serviceId),
        service_name: params.service,
        vehicle_category: params.category,
        vehicle_make: params.vehicleMake ?? "-",
        duration: params.duration,
        price: price,
        latitude: userLocation.coords.latitude,
        longitude: userLocation.coords.longitude,
        accuracy: userLocation.coords.accuracy,
        status: "Menunggu",
      });

      if (error) {
        throw error;
      }

      console.log("Booking berhasil disimpan ke Supabase.");

      // Mengirim notifikasi setelah booking berhasil disimpan
      await sendBookingNotification();

      // Menampilkan halaman sukses
      setBookingSuccess(true);
    } catch (error: any) {
      console.error("Gagal menyimpan booking:", error);

      Alert.alert(
        "Booking Gagal",
        error.message ?? "Terjadi kesalahan saat menyimpan booking.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Kembali ke halaman utama
  function finishBooking() {
    router.replace("/");
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>Konfirmasi Booking</Text>
        <Text style={styles.subtitle}>Periksa layanan pilihanmu</Text>
      </View>

      {bookingSuccess ? (
        <View style={styles.successCard}>
          <Text style={styles.successIcon}>✓</Text>

          <Text style={styles.successTitle}>Booking Berhasil!</Text>

          <Text style={styles.successMessage}>
            Layanan {params.service ?? "servis"} berhasil disimpan ke database.
          </Text>

          <Pressable style={styles.button} onPress={finishBooking}>
            <Text style={styles.buttonText}>Kembali ke Beranda</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.duration}>Nama layanan</Text>
          <Text style={styles.serviceName}>{params.service ?? "-"}</Text>

          <Text style={styles.duration}>Jenis kendaraan</Text>
          <Text style={styles.serviceName}>{params.category ?? "-"}</Text>

          {params.vehicleMake ? (
            <>
              <Text style={styles.duration}>Merek kendaraan</Text>
              <Text style={styles.serviceName}>{params.vehicleMake}</Text>
            </>
          ) : null}

          <Text style={styles.duration}>Durasi</Text>
          <Text style={styles.serviceName}>{params.duration ?? "-"}</Text>

          <Text style={styles.duration}>Harga</Text>
          <Text style={styles.price}>
            {"Rp" + price.toLocaleString("id-ID")}
          </Text>

          {/* Informasi lokasi GPS */}
          <Text style={styles.duration}>Lokasi Booking (GPS)</Text>

          {locationLoading ? (
            <View style={{ paddingVertical: 10 }}>
              <ActivityIndicator size="small" color="#333" />
              <Text style={{ marginTop: 8 }}>Sedang mengambil lokasi...</Text>
            </View>
          ) : userLocation ? (
            <View>
              <Text style={styles.duration}>
                Latitude: {userLocation.coords.latitude}
              </Text>

              <Text style={styles.duration}>
                Longitude: {userLocation.coords.longitude}
              </Text>

              <Text style={styles.duration}>
                Akurasi: {userLocation.coords.accuracy ?? "-"} meter
              </Text>
            </View>
          ) : (
            <View>
              <Text style={{ color: "red", marginVertical: 8 }}>
                Lokasi belum tersedia.
              </Text>

              <Pressable
                style={styles.secondaryButton}
                onPress={getUserLocation}
              >
                <Text style={styles.secondaryButtonText}>
                  Coba Ambil Lokasi Lagi
                </Text>
              </Pressable>
            </View>
          )}

          {/* Tombol konfirmasi booking */}
          <Pressable
            style={styles.button}
            onPress={confirmBooking}
            disabled={saving || locationLoading || !userLocation}
          >
            <Text style={styles.buttonText}>
              {saving ? "Menyimpan Booking..." : "Konfirmasi Booking"}
            </Text>
          </Pressable>

          {/* Tombol kembali */}
          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.back()}
            disabled={saving}
          >
            <Text style={styles.secondaryButtonText}>Kembali</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
