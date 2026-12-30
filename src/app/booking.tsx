import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import * as Location from "expo-location";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { styles } from "../styles";

export default function BookingScreen() {
  const params = useLocalSearchParams<{
    serviceId?: string;
    service?: string;
    category?: string;
    price?: string;
    duration?: string;
    vehicleMake?: string;
    vehicleType?: string;
    vehicleModel?: string;
    vehicleYear?: string;
    licensePlate?: string;
    vehicleNotes?: string;
    workshopId?: string;
    workshopName?: string;
    workshopAddress?: string;
    workshopLatitude?: string;
    workshopLongitude?: string;
    distanceFromSearchOrigin?: string;
    workshopType?: string;
    workshopServiceMessage?: string;
  }>();

  const { user } = useAuth();

  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [userLocation, setUserLocation] =
    useState<Location.LocationObject | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);

  const price = Number(params.price ?? 0);

  async function openWorkshopLocation() {
    const latitude = Number(params.workshopLatitude);
    const longitude = Number(params.workshopLongitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

    try {
      await Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
      );
    } catch (error) {
      console.error("Gagal membuka lokasi bengkel:", error);
      Alert.alert(
        "Peta Tidak Dapat Dibuka",
        "Coba buka tautan lokasi lagi atau periksa aplikasi peta.",
      );
    }
  }

  // Meminta izin notifikasi browser
  async function requestWebNotificationPermission() {
    if (Platform.OS !== "web") return false;

    if (typeof window === "undefined" || !("Notification" in window)) {
      console.log("Browser tidak mendukung notifikasi.");
      return false;
    }

    try {
      let permission = Notification.permission;

      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      console.log("Izin notifikasi browser:", permission);

      return permission === "granted";
    } catch (error) {
      console.error("Gagal meminta izin notifikasi browser:", error);
      return false;
    }
  }

  // Mengirim notifikasi booking berhasil
  async function sendBookingNotification() {
    const title = "Booking Berhasil!";
    const body = `Booking layanan ${params.service ?? "servis"} berhasil dibuat. Silakan tunggu konfirmasi dari bengkel.`;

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
        new Notification(title, {
          body,
        });

        console.log("Notifikasi Web berhasil ditampilkan.");
      } catch (error) {
        console.error("Gagal menampilkan notifikasi Web:", error);
      }

      return;
    }

    try {
      const Notifications = await import("expo-notifications");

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
          title,
          body,
          sound: "default",
          data: {
            type: "booking_success",
            screen: "/",
          },
        },
        trigger: null,
      });

      console.log("Notifikasi native berhasil dikirim.");
    } catch (error) {
      console.error("Gagal mengirim notifikasi native:", error);
    }
  }

  // Mengambil lokasi GPS pengguna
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

  // Menyimpan booking ke Supabase
  async function confirmBooking() {
    if (savingRef.current) return;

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

    if (!Number.isFinite(price) || price < 0) {
      Alert.alert(
        "Harga Layanan Tidak Valid",
        "Kembali dan pilih layanan lagi.",
      );
      return;
    }

    if (
      params.vehicleType &&
      ((params.vehicleType !== "motor" && params.vehicleType !== "mobil") ||
        !params.vehicleMake?.trim() ||
        !params.vehicleModel?.trim() ||
        !Number.isInteger(Number(params.vehicleYear)) ||
        Number(params.vehicleYear) < 1886 ||
        Number(params.vehicleYear) > new Date().getFullYear() + 1 ||
        !params.workshopId ||
        !params.workshopName ||
        !Number.isFinite(Number(params.workshopLatitude)) ||
        !Number.isFinite(Number(params.workshopLongitude)))
    ) {
      Alert.alert(
        "Data Kendaraan Tidak Valid",
        "Kembali dan lengkapi data kendaraan terlebih dahulu.",
      );
      return;
    }

    try {
      savingRef.current = true;
      setSaving(true);

      // Meminta izin notifikasi web sebelum menyimpan booking
      if (Platform.OS === "web") {
        await requestWebNotificationPermission();
      }

      const { error } = await supabase.from("bookings").insert({
        user_id: user.id,
        service_id: Number(params.serviceId),
        service_name: params.service,
        vehicle_category:
          params.vehicleType === "motor"
            ? "Motor"
            : params.vehicleType === "mobil"
              ? "Mobil"
              : params.category,
        vehicle_make: params.vehicleMake ?? "-",
        duration: params.duration,
        price: price,
        latitude: userLocation.coords.latitude,
        longitude: userLocation.coords.longitude,
        accuracy: userLocation.coords.accuracy,
        status: "Menunggu",
      });

      if (error) throw error;

      console.log("Booking berhasil disimpan ke Supabase.");

      // Mengirim notifikasi setelah booking berhasil disimpan
      await sendBookingNotification();

      setBookingSuccess(true);
    } catch (error: any) {
      console.error("Gagal menyimpan booking:", error);

      Alert.alert(
        "Booking Gagal",
        error.message ?? "Terjadi kesalahan saat menyimpan booking.",
      );
    } finally {
      savingRef.current = false;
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
        <Text style={styles.subtitle}>
          Periksa detail layanan, kendaraan, dan bengkel pilihanmu.
        </Text>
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

          <Text style={styles.duration}>Kategori layanan</Text>
          <Text style={styles.serviceName}>{params.category ?? "-"}</Text>

          <Text style={styles.duration}>Jenis kendaraan</Text>
          <Text style={styles.serviceName}>
            {params.vehicleType === "motor"
              ? "Motor"
              : params.vehicleType === "mobil"
                ? "Mobil"
                : params.category ?? "-"}
          </Text>

          {params.vehicleMake ? (
            <>
              <Text style={styles.duration}>Merek dan model</Text>
              <Text style={styles.serviceName}>
                {params.vehicleMake} {params.vehicleModel ?? ""}
              </Text>
              <Text style={styles.duration}>Tahun kendaraan</Text>
              <Text style={styles.serviceName}>{params.vehicleYear ?? "-"}</Text>
            </>
          ) : null}

          {params.licensePlate ? (
            <>
              <Text style={styles.duration}>Nomor polisi</Text>
              <Text style={styles.serviceName}>{params.licensePlate}</Text>
            </>
          ) : null}

          {params.vehicleNotes ? (
            <>
              <Text style={styles.duration}>Catatan kendaraan</Text>
              <Text style={styles.serviceName}>{params.vehicleNotes}</Text>
            </>
          ) : null}

          <Text style={styles.duration}>Bengkel</Text>
          <Text style={styles.serviceName}>{params.workshopName ?? "-"}</Text>
          {params.workshopAddress ? (
            <Text style={styles.duration}>{params.workshopAddress}</Text>
          ) : null}
          {params.distanceFromSearchOrigin ? (
            <Text style={styles.duration}>
              Jarak dari pusat Malang: {params.distanceFromSearchOrigin}
            </Text>
          ) : null}
          {params.workshopType ? (
            <Text style={styles.duration}>
              Jenis bengkel: {params.workshopType}
            </Text>
          ) : null}
          {params.workshopServiceMessage ? (
            <Text style={styles.duration}>
              {params.workshopServiceMessage}
            </Text>
          ) : null}
          {params.workshopLatitude && params.workshopLongitude ? (
            <Pressable
              style={styles.secondaryButton}
              onPress={openWorkshopLocation}
            >
              <Text style={styles.secondaryButtonText}>
                Buka Lokasi Bengkel
              </Text>
            </Pressable>
          ) : null}

          <Text style={styles.duration}>Durasi</Text>
          <Text style={styles.serviceName}>{params.duration ?? "-"}</Text>

          <Text style={styles.duration}>Harga</Text>
          <Text style={styles.price}>
            {"Rp" + price.toLocaleString("id-ID")}
          </Text>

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
                disabled={locationLoading}
              >
                <Text style={styles.secondaryButtonText}>
                  Coba Ambil Lokasi Lagi
                </Text>
              </Pressable>
            </View>
          )}

          <Pressable
            style={styles.button}
            onPress={confirmBooking}
            disabled={saving || locationLoading || !userLocation}
          >
            <Text style={styles.buttonText}>
              {saving ? "Menyimpan Booking..." : "Konfirmasi Booking"}
            </Text>
          </Pressable>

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
