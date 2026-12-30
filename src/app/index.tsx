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

import { supabase } from "../../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { styles } from "../styles";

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

  // Filter kategori layanan
  const filters: ServiceFilter[] = ["Semua", "Motor", "Mobil"];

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
        onPress={() => router.push("/notifications")}
        style={{
          backgroundColor: "#2563eb",
          padding: 15,
          borderRadius: 10,
          marginTop: 10,
        }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>
          Pengingat Servis Pagi - 08.00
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
                router.push({
                  pathname: "/workshops",
                  params: {
                    serviceId: String(service.id),
                    service: service.name,
                    category: service.category,
                    price: String(service.price),
                    duration: service.duration,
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
