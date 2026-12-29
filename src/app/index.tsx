import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  getMotorcycleMakes,
  getMotorcycleMakesWithThen,
  getVehicleMakes,
  getVehicleMakesOrEmpty,
} from "../services/vehicleApi";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { styles } from "../styles";
import type { VehicleMake } from "../types/vehicle";

type VehicleType = "Motor" | "Mobil";
type ServiceFilter = "Semua" | VehicleType;

interface Service {
  id: number;
  name: string;
  category: VehicleType;
  price: number;
  duration: string;
  color: string;
}

// Fungsi mengubah angka menjadi format Rupiah
function formatPrice(price: number) {
  return "Rp" + Number(price).toLocaleString("id-ID");
}

export default function HomeScreen() {
  // Mengambil data pengguna dan fungsi logout
  const { user, signOut } = useAuth();
  const [logoutLoading, setLogoutLoading] = useState(false);

  // Menangani proses logout
  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      const { error } = await signOut();

      if (error) throw error;

      router.replace("/login");
    } catch (error: any) {
      Alert.alert("Logout Gagal", error.message);
    } finally {
      setLogoutLoading(false);
    }
  };

  // Pencarian dan filter layanan
  const [keyword, setKeyword] = useState("");
  const [activeFilter, setActiveFilter] = useState<ServiceFilter>("Semua");

  // Data layanan dari Supabase
  const [services, setServices] = useState<Service[]>([]);
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [serviceLoading, setServiceLoading] = useState(true);

  // Mengambil daftar layanan dari Supabase
  const loadServices = async () => {
    try {
      setServiceLoading(true);

      const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("id", { ascending: true });

      if (error) throw error;

      setServices((data ?? []) as Service[]);
    } catch (error: any) {
      console.error("Gagal mengambil layanan:", error);
      Alert.alert(
        "Gagal Memuat Layanan",
        error.message ?? "Data layanan gagal dimuat.",
      );
    } finally {
      setServiceLoading(false);
    }
  };

  // Mengambil layanan saat halaman pertama dibuka
  useEffect(() => {
    loadServices();
  }, []);

  // Filter layanan berdasarkan pencarian dan kategori
  useEffect(() => {
    const result = services.filter((service) => {
      const matchesKeyword = service.name
        .toLowerCase()
        .includes(keyword.toLowerCase());

      const matchesCategory =
        activeFilter === "Semua" || service.category === activeFilter;

      return matchesKeyword && matchesCategory;
    });

    setFilteredServices(result);
  }, [keyword, activeFilter, services]);

  // Filter tampilan merek kendaraan
  const [activeVehicleFilter, setActiveVehicleFilter] =
    useState<VehicleType>("Mobil");

  // Data merek mobil dari API
  const [vehicleMakes, setVehicleMakes] = useState<VehicleMake[]>([]);

  // Data merek motor dari API
  const [motorcycleMakes, setMotorcycleMakes] = useState<VehicleMake[]>([]);

  // Merek mobil yang dipilih
  const [selectedCar, setSelectedCar] = useState<VehicleMake | null>(null);

  // Merek motor yang dipilih
  const [selectedMotor, setSelectedMotor] = useState<VehicleMake | null>(null);

  // Status loading API kendaraan
  const [loading, setLoading] = useState(true);

  // Pesan error API kendaraan
  const [errorMessage, setErrorMessage] = useState("");

  // Mengambil data merek mobil dan motor dari API
  const loadVehicleMakes = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      // 1. Async/Await + Promise.all
      const [carsAsync, motorcyclesAsync] = await Promise.all([
        getVehicleMakes().catch((error: unknown) => {
          console.error(
            "Gagal mengambil data mobil dengan async/await:",
            error,
          );
          return Promise.resolve<VehicleMake[]>([]);
        }),
        getMotorcycleMakes().catch((error: unknown) => {
          console.error(
            "Gagal mengambil data motor dengan async/await:",
            error,
          );
          return Promise.resolve<VehicleMake[]>([]);
        }),
      ]);

      // 2. Fetch + Promise .then()
      const [carsThen, motorcyclesThen] = await Promise.all([
        getVehicleMakesOrEmpty(),
        getMotorcycleMakesWithThen().catch((error: unknown) => {
          console.error("Gagal mengambil data motor dengan .then():", error);
          return Promise.resolve<VehicleMake[]>([]);
        }),
      ]);

      // 3. Menyimpan data ke dalam state
      const finalCars = carsAsync.length > 0 ? carsAsync : carsThen;

      const finalMotorcycles =
        motorcyclesAsync.length > 0 ? motorcyclesAsync : motorcyclesThen;

      setVehicleMakes(finalCars);
      setMotorcycleMakes(finalMotorcycles);

      console.log("=== HASIL ASYNC/AWAIT ===");
      console.log("Jumlah merek mobil:", carsAsync.length);
      console.log("Jumlah merek motor:", motorcyclesAsync.length);

      console.log("=== HASIL .THEN() ===");
      console.log("Jumlah merek mobil:", carsThen.length);
      console.log("Jumlah merek motor:", motorcyclesThen.length);

      if (finalCars.length === 0 && finalMotorcycles.length === 0) {
        setErrorMessage(
          "Data kendaraan tidak tersedia. Periksa koneksi internet lalu coba lagi.",
        );
      }
    } catch (error) {
      console.error("Kesalahan mengambil data kendaraan:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data",
      );
    } finally {
      setLoading(false);
    }
  };

  // Mengambil data kendaraan saat halaman pertama dibuka
  useEffect(() => {
    loadVehicleMakes();
  }, []);

  // Memilih merek mobil
  const handleSelectCar = (vehicle: VehicleMake) => {
    setSelectedCar(vehicle);

    Alert.alert("Kendaraan Dipilih", `Merek mobil: ${vehicle.MakeName}`);
  };

  // Memilih merek motor
  const handleSelectMotor = (vehicle: VehicleMake) => {
    setSelectedMotor(vehicle);

    Alert.alert("Kendaraan Dipilih", `Merek motor: ${vehicle.MakeName}`);
  };

  // Filter kategori layanan
  const filters: ServiceFilter[] = ["Semua", "Motor", "Mobil"];

  // Filter kategori kendaraan
  const vehicleFilters: VehicleType[] = ["Mobil", "Motor"];

  return (
    <ScrollView style={styles.container}>
      {/* HEADER BENGKELIN */}
      <View style={styles.header}>
        <Text style={styles.logo}>Bengkelin</Text>
        <Text style={styles.subtitle}>Solusi servis kendaraan kamu</Text>

        {/* Menampilkan akun yang sedang login */}
        <Text style={{ marginTop: 10, color: "#666" }}>
          Login sebagai: {user?.email}
        </Text>

        <Pressable
          style={[styles.button, { marginTop: 10, backgroundColor: "#dc3545" }]}
          onPress={handleLogout}
          disabled={logoutLoading}
        >
          <Text style={styles.buttonText}>
            {logoutLoading ? "Sedang Logout..." : "Logout"}
          </Text>
        </Pressable>
      </View>

      {/* INFORMASI MEREK KENDARAAN */}
      <View style={styles.card}>
        <Text style={styles.serviceName}>Informasi Merek Kendaraan</Text>

        <Text style={styles.duration}>
          Pilih jenis kendaraan untuk melihat daftar mereknya.
        </Text>

        {/* FILTER MOBIL DAN MOTOR */}
        <View style={styles.filterRow}>
          {vehicleFilters.map((filter) => (
            <Pressable
              key={filter}
              style={[
                styles.filterButton,
                activeVehicleFilter === filter && styles.activeFilterButton,
              ]}
              onPress={() => setActiveVehicleFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeVehicleFilter === filter && styles.activeFilterText,
                ]}
              >
                {filter}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* KONDISI LOADING KENDARAAN */}
        {loading ? (
          <View
            style={{
              padding: 15,
              alignItems: "center",
            }}
          >
            <ActivityIndicator size="large" color="#333" />
            <Text style={{ marginTop: 10 }}>
              Sedang mengambil data dari server...
            </Text>
          </View>
        ) : errorMessage ? (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: "red" }}>{errorMessage}</Text>

            <Pressable style={styles.button} onPress={loadVehicleMakes}>
              <Text style={styles.buttonText}>Coba Lagi</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ marginTop: 15 }}>
            {/* DAFTAR MEREK MOBIL */}
            {activeVehicleFilter === "Mobil" && (
              <View>
                <Text style={[styles.serviceName, { marginBottom: 10 }]}>
                  Daftar Merek Mobil
                </Text>

                {vehicleMakes.length > 0 ? (
                  vehicleMakes.slice(0, 12).map((vehicle) => (
                    <Pressable
                      key={vehicle.MakeId}
                      onPress={() => handleSelectCar(vehicle)}
                      style={{
                        padding: 12,
                        marginBottom: 8,
                        borderRadius: 8,
                        borderWidth: 1,
                        backgroundColor:
                          selectedCar?.MakeId === vehicle.MakeId
                            ? "#d1e7dd"
                            : "#f2f2f2",
                        borderColor:
                          selectedCar?.MakeId === vehicle.MakeId
                            ? "#198754"
                            : "#dddddd",
                      }}
                    >
                      <Text style={{ fontWeight: "bold" }}>
                        {vehicle.MakeName}
                      </Text>

                      <Text
                        style={{
                          fontSize: 12,
                          color: "#666",
                        }}
                      >
                        {selectedCar?.MakeId === vehicle.MakeId
                          ? "Merek dipilih"
                          : "Tekan untuk memilih"}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.duration}>
                    Data merek mobil tidak ditemukan.
                  </Text>
                )}

                {selectedCar && (
                  <Text style={{ marginTop: 5 }}>
                    Mobil pilihan: {selectedCar.MakeName}
                  </Text>
                )}
              </View>
            )}

            {/* DAFTAR MEREK MOTOR */}
            {activeVehicleFilter === "Motor" && (
              <View>
                <Text style={[styles.serviceName, { marginBottom: 10 }]}>
                  Daftar Merek Motor
                </Text>

                {motorcycleMakes.length > 0 ? (
                  motorcycleMakes.slice(0, 12).map((motor) => (
                    <Pressable
                      key={motor.MakeId}
                      onPress={() => handleSelectMotor(motor)}
                      style={{
                        padding: 12,
                        marginBottom: 8,
                        borderRadius: 8,
                        borderWidth: 1,
                        backgroundColor:
                          selectedMotor?.MakeId === motor.MakeId
                            ? "#d1e7dd"
                            : "#f2f2f2",
                        borderColor:
                          selectedMotor?.MakeId === motor.MakeId
                            ? "#198754"
                            : "#dddddd",
                      }}
                    >
                      <Text style={{ fontWeight: "bold" }}>
                        {motor.MakeName}
                      </Text>

                      <Text
                        style={{
                          fontSize: 12,
                          color: "#666",
                        }}
                      >
                        {selectedMotor?.MakeId === motor.MakeId
                          ? "Merek dipilih"
                          : "Tekan untuk memilih"}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.duration}>
                    Data merek motor tidak ditemukan.
                  </Text>
                )}

                {selectedMotor && (
                  <Text style={{ marginTop: 5 }}>
                    Motor pilihan: {selectedMotor.MakeName}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
      </View>

      {/* PENCARIAN LAYANAN */}
      <Text style={styles.sectionTitle}>Cari Layanan Servis</Text>

      <TextInput
        style={styles.searchInput}
        value={keyword}
        onChangeText={setKeyword}
        placeholder="Contoh: ganti oli..."
      />

      {/* FILTER LAYANAN */}
      <View style={styles.filterRow}>
        {filters.map((filter) => (
          <Pressable
            key={filter}
            style={[
              styles.filterButton,
              activeFilter === filter && styles.activeFilterButton,
            ]}
            onPress={() => setActiveFilter(filter)}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === filter && styles.activeFilterText,
              ]}
            >
              {filter}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => router.push("/push")}
        style={{
          backgroundColor: "#2563eb",
          padding: 15,
          borderRadius: 10,
          marginTop: 10,
        }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>
          Push Notification
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push("/notifications")}
        style={{
          backgroundColor: "#2563eb",
          padding: 15,
          borderRadius: 10,
          marginTop: 10,
        }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>
          Notification
        </Text>
      </Pressable>

      <Pressable
        onPress={() => router.push("/bookingreminder")}
        style={{
          backgroundColor: "#2563eb",
          padding: 15,
          borderRadius: 10,
          marginTop: 10,
        }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>
          Notification
        </Text>
      </Pressable>

      {/* JUMLAH LAYANAN */}
      <View style={styles.listHeading}>
        <Text style={styles.sectionTitle}>Layanan Bengkel</Text>

        <Text style={styles.resultCount}>
          {filteredServices.length} layanan
        </Text>
      </View>

      {/* DAFTAR LAYANAN DARI SUPABASE */}
      {serviceLoading ? (
        <View style={{ padding: 20, alignItems: "center" }}>
          <ActivityIndicator size="large" color="#333" />
          <Text style={{ marginTop: 10 }}>
            Sedang mengambil data layanan...
          </Text>
        </View>
      ) : filteredServices.length > 0 ? (
        filteredServices.map((service) => (
          <View key={service.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.serviceName}>{service.name}</Text>

              <Text style={styles.category}>{service.category}</Text>
            </View>

            <Text style={styles.duration}>Durasi: {service.duration}</Text>

            <Text style={styles.price}>{formatPrice(service.price)}</Text>

            {/* TOMBOL BOOKING */}
            <Pressable
              style={styles.button}
              onPress={() => {
                // Mengambil merek sesuai kategori layanan
                const selectedVehicle =
                  service.category === "Mobil" ? selectedCar : selectedMotor;

                // Memastikan merek sudah dipilih
                if (!selectedVehicle) {
                  Alert.alert(
                    "Pilih Kendaraan",
                    `Silakan pilih merek ${service.category.toLowerCase()} terlebih dahulu.`,
                  );
                  return;
                }

                // Mengirim data layanan dan kendaraan ke halaman booking
                router.push({
                  pathname: "/booking",
                  params: {
                    serviceId: String(service.id),
                    service: service.name,
                    category: service.category,
                    price: String(service.price),
                    duration: service.duration,
                    vehicleMake: selectedVehicle.MakeName,
                  },
                });
              }}
            >
              <Text style={styles.buttonText}>Booking Sekarang</Text>
            </Pressable>
          </View>
        ))
      ) : (
        <View style={styles.card}>
          <Text style={styles.serviceName}>Layanan tidak ditemukan</Text>

          <Text style={styles.duration}>
            {services.length === 0
              ? "Belum ada data layanan di database."
              : "Coba kata kunci atau kategori yang lain."}
          </Text>

          {services.length === 0 && (
            <Pressable style={styles.button} onPress={loadServices}>
              <Text style={styles.buttonText}>Muat Ulang Layanan</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* FOOTER BENGKELIN */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Bengkelin © 2026</Text>

        <Text style={styles.footerSubText}>
          Servis mudah, kendaraan nyaman.
        </Text>
      </View>
    </ScrollView>
  );
}
