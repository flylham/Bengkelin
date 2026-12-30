import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import type { VehicleType } from "../types/workshop";
import { styles } from "../styles";

export default function VehicleDetailsScreen() {
  const params = useLocalSearchParams<{
    serviceId?: string;
    service?: string;
    category?: string;
    price?: string;
    duration?: string;
    vehicleType?: string;
    workshopId?: string;
    workshopName?: string;
    workshopAddress?: string;
    workshopLatitude?: string;
    workshopLongitude?: string;
    distanceFromSearchOrigin?: string;
    workshopType?: string;
    workshopServiceMessage?: string;
  }>();

  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [notes, setNotes] = useState("");

  function continueToConfirmation() {
    const parsedYear = Number(year);
    const currentYear = new Date().getFullYear();
    const latitude = Number(params.workshopLatitude);
    const longitude = Number(params.workshopLongitude);
    const vehicleType: VehicleType | null =
      params.vehicleType === "motor" || params.vehicleType === "mobil"
        ? params.vehicleType
        : null;

    const validBooking =
      Boolean(params.serviceId) &&
      Number.isInteger(Number(params.serviceId)) &&
      Boolean(params.service) &&
      Boolean(params.category) &&
      Number.isFinite(Number(params.price)) &&
      Number(params.price) >= 0 &&
      Boolean(params.duration) &&
      Boolean(params.workshopId) &&
      Boolean(params.workshopName) &&
      Number.isFinite(latitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      Number.isFinite(longitude) &&
      longitude >= -180 &&
      longitude <= 180 &&
      vehicleType !== null;

    if (!validBooking || !vehicleType) {
      Alert.alert(
        "Data Booking Tidak Valid",
        "Kembali dan pilih layanan serta bengkel lagi.",
      );
      return;
    }

    if (!make.trim() || !model.trim()) {
      Alert.alert(
        "Data Kendaraan Belum Lengkap",
        "Merek dan model kendaraan wajib diisi.",
      );
      return;
    }

    if (
      !Number.isInteger(parsedYear) ||
      parsedYear < 1886 ||
      parsedYear > currentYear + 1
    ) {
      Alert.alert(
        "Tahun Kendaraan Tidak Valid",
        `Masukkan tahun kendaraan antara 1886 dan ${currentYear + 1}.`,
      );
      return;
    }

    router.push({
      pathname: "/booking",
      params: {
        serviceId: params.serviceId,
        service: params.service,
        category: params.category,
        price: params.price,
        duration: params.duration,
        vehicleType,
        vehicleMake: make.trim(),
        vehicleModel: model.trim(),
        vehicleYear: String(parsedYear),
        licensePlate: licensePlate.trim(),
        vehicleNotes: notes.trim(),
        workshopId: params.workshopId,
        workshopName: params.workshopName,
        workshopAddress: params.workshopAddress ?? "Alamat tidak tersedia",
        workshopLatitude: params.workshopLatitude,
        workshopLongitude: params.workshopLongitude,
        distanceFromSearchOrigin: params.distanceFromSearchOrigin ?? "-",
        workshopType: params.workshopType ?? "-",
        workshopServiceMessage: params.workshopServiceMessage ?? "",
      },
    });
  }

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.logo}>Data Kendaraan</Text>
        <Text style={styles.subtitle}>
          Isi detail kendaraan sebelum memeriksa konfirmasi booking.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.duration}>Layanan</Text>
        <Text style={styles.serviceName}>{params.service ?? "-"}</Text>
        <Text style={styles.duration}>
          Kategori layanan: {params.category ?? "-"}
        </Text>
        <Text style={styles.duration}>
          Jenis kendaraan:{" "}
          {params.vehicleType === "motor"
            ? "Motor"
            : params.vehicleType === "mobil"
              ? "Mobil"
              : "-"}
        </Text>
        <Text style={styles.duration}>
          Harga: Rp{Number(params.price ?? 0).toLocaleString("id-ID")}
        </Text>
        <Text style={styles.duration}>
          Bengkel: {params.workshopName ?? "-"}
        </Text>
        <Text style={styles.duration}>
          {params.workshopAddress ?? "Alamat tidak tersedia"}
        </Text>
        <Text style={styles.duration}>
          Jarak dari pusat Malang: {params.distanceFromSearchOrigin ?? "-"}
        </Text>
        {params.workshopServiceMessage ? (
          <Text style={styles.duration}>
            {params.workshopServiceMessage}
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Detail kendaraan</Text>

        <Text style={styles.duration}>Jenis kendaraan</Text>
        <Text style={styles.searchInput}>
          {params.vehicleType === "motor"
            ? "Motor"
            : params.vehicleType === "mobil"
              ? "Mobil"
              : "Belum dipilih"}
        </Text>

        <Text style={styles.duration}>Merek</Text>
        <TextInput
          style={styles.searchInput}
          value={make}
          onChangeText={setMake}
          placeholder="Contoh: Honda"
          autoCapitalize="words"
        />

        <Text style={styles.duration}>Model</Text>
        <TextInput
          style={styles.searchInput}
          value={model}
          onChangeText={setModel}
          placeholder="Contoh: Vario 160"
          autoCapitalize="words"
        />

        <Text style={styles.duration}>Tahun kendaraan</Text>
        <TextInput
          style={styles.searchInput}
          value={year}
          onChangeText={setYear}
          placeholder="Contoh: 2022"
          keyboardType="number-pad"
          maxLength={4}
        />

        <Text style={styles.duration}>Nomor polisi (opsional)</Text>
        <TextInput
          style={styles.searchInput}
          value={licensePlate}
          onChangeText={setLicensePlate}
          placeholder="Contoh: N 1234 AB"
          autoCapitalize="characters"
        />

        <Text style={styles.duration}>Catatan kendaraan (opsional)</Text>
        <TextInput
          style={[
            styles.searchInput,
            { minHeight: 88, textAlignVertical: "top" },
          ]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Catatan tambahan"
          multiline
        />

        <Pressable style={styles.button} onPress={continueToConfirmation}>
          <Text style={styles.buttonText}>Lanjut ke Konfirmasi</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Kembali ke Bengkel</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
