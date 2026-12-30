import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS,
  MALANG_SEARCH_ORIGIN,
  MAX_WORKSHOP_SEARCH_RADIUS_METERS,
  searchMalangWorkshops,
} from "../services/workshopApi";
import { styles } from "../styles";
import type { VehicleType, Workshop } from "../types/workshop";

export default function WorkshopsScreen() {
  const params = useLocalSearchParams<{
    serviceId?: string;
    service?: string;
    category?: string;
    price?: string;
    duration?: string;
  }>();
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [radiusMeters, setRadiusMeters] = useState(
    DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS,
  );
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  async function loadWorkshops() {
    if (!vehicleType || loading) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const results = await searchMalangWorkshops(vehicleType, radiusMeters);
      setWorkshops(results);
      setHasSearched(true);
    } catch (error) {
      setWorkshops([]);
      setHasSearched(false);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Gagal mencari bengkel. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function openWorkshopLocation(workshop: Workshop) {
    const url = `https://www.google.com/maps/search/?api=1&query=${workshop.latitude},${workshop.longitude}`;

    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error("Gagal membuka lokasi bengkel:", error);
      Alert.alert(
        "Peta Tidak Dapat Dibuka",
        "Coba buka tautan lokasi lagi atau periksa aplikasi peta.",
      );
    }
  }

  function selectWorkshop(workshop: Workshop) {
    if (
      !vehicleType ||
      !params.serviceId ||
      !Number.isFinite(Number(params.serviceId)) ||
      !params.service ||
      !params.category ||
      !params.duration ||
      !Number.isFinite(Number(params.price))
    ) {
      Alert.alert(
        "Data Booking Tidak Lengkap",
        "Kembali ke beranda, pilih layanan, lalu cari bengkel lagi.",
      );
      return;
    }

    router.push({
      pathname: "/vehicle-details",
      params: {
        serviceId: params.serviceId,
        service: params.service,
        category: params.category,
        price: params.price,
        duration: params.duration,
        vehicleType,
        workshopId: workshop.id,
        workshopName: workshop.name,
        workshopAddress: workshop.address,
        workshopLatitude: String(workshop.latitude),
        workshopLongitude: String(workshop.longitude),
        distanceFromSearchOrigin: workshop.distanceLabel,
        workshopType: workshop.type,
        workshopServiceMessage: workshop.serviceTypeMessage,
      },
    });
  }

  function chooseVehicleType(type: VehicleType) {
    setVehicleType(type);
    setWorkshops([]);
    setHasSearched(false);
    setErrorMessage(null);
  }

  function chooseRadius(radius: number) {
    setRadiusMeters(radius);
    setWorkshops([]);
    setHasSearched(false);
    setErrorMessage(null);
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>Bengkel di Malang</Text>
        <Text style={styles.subtitle}></Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.duration}>Layanan yang dipilih</Text>
        <Text style={styles.serviceName}>{params.service ?? "-"}</Text>
        <Text style={styles.duration}>
          {params.category ?? "-"} - {params.duration ?? "-"}
        </Text>
        <Text style={styles.price}>
          Rp{Number(params.price ?? 0).toLocaleString("id-ID")}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Jenis kendaraan</Text>
        <View style={styles.filterRow}>
          {(["motor", "mobil"] as const).map((type) => (
            <Pressable
              key={type}
              style={[
                styles.filterButton,
                vehicleType === type && styles.activeFilterButton,
              ]}
              onPress={() => chooseVehicleType(type)}
            >
              <Text
                style={[
                  styles.filterText,
                  vehicleType === type && styles.activeFilterText,
                ]}
              >
                {type === "motor" ? "Motor" : "Mobil"}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.duration}>
          Titik pencarian: {MALANG_SEARCH_ORIGIN.latitude},{" "}
          {MALANG_SEARCH_ORIGIN.longitude}
        </Text>
        <Text style={styles.duration}>
          Jarak dihitung dari titik pusat tersebut. Hasil radius dapat mencakup
          area pinggiran Malang.
        </Text>

        <Pressable
          style={styles.secondaryButton}
          onPress={() =>
            chooseRadius(
              radiusMeters === DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS
                ? MAX_WORKSHOP_SEARCH_RADIUS_METERS
                : DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS,
            )
          }
        >
          <Text style={styles.secondaryButtonText}>
            {radiusMeters === DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS
              ? "Perluas ke 20 km"
              : "Gunakan radius 10 km"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.button}
          onPress={loadWorkshops}
          disabled={!vehicleType || loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Mencari bengkel..." : "Cari Bengkel"}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={[styles.card, { alignItems: "center" }]}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={[styles.duration, { marginTop: 10 }]}>
            Mengambil data bengkel dari OpenStreetMap...
          </Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.card}>
          <Text style={styles.serviceName}>Pencarian gagal</Text>
          <Text style={styles.duration}>{errorMessage}</Text>
          <Pressable
            style={styles.button}
            onPress={loadWorkshops}
            disabled={!vehicleType}
          >
            <Text style={styles.buttonText}>Coba Lagi</Text>
          </Pressable>
        </View>
      ) : hasSearched && workshops.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.serviceName}>Bengkel tidak ditemukan</Text>
          <Text style={styles.duration}>
            Tidak ada data bengkel untuk {vehicleType} dalam radius{" "}
            {radiusMeters / 1000} km. Coba perluas radius pencarian.
          </Text>
        </View>
      ) : null}

      {workshops.map((workshop) => (
        <View key={workshop.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.serviceName}>{workshop.name}</Text>
            <Text style={styles.category}>{workshop.distanceLabel}</Text>
          </View>
          <Text style={styles.duration}>{workshop.address}</Text>
          <Text style={styles.duration}>Jenis bengkel: {workshop.type}</Text>
          <Text style={styles.duration}>{workshop.serviceTypeMessage}</Text>
          {workshop.openingHours ? (
            <Text style={styles.duration}>
              Jam buka: {workshop.openingHours}
            </Text>
          ) : null}
          {workshop.phone ? (
            <Text style={styles.duration}>Telepon: {workshop.phone}</Text>
          ) : null}
          {workshop.website ? (
            <Text style={styles.duration}>Website: {workshop.website}</Text>
          ) : null}
          <Pressable
            style={styles.button}
            onPress={() => openWorkshopLocation(workshop)}
          >
            <Text style={styles.buttonText}>Buka Lokasi</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => selectWorkshop(workshop)}
          >
            <Text style={styles.secondaryButtonText}>Pilih Bengkel</Text>
          </Pressable>
        </View>
      ))}

      {!vehicleType && !hasSearched ? (
        <View style={styles.card}>
          <Text style={styles.duration}>
            Pilih jenis kendaraan sebelum mencari bengkel.
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
