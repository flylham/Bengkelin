import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type PickedDocument = {
  name: string;
  size?: number;
  mimeType?: string;
  uri: string;
};

export default function DokumenScreen() {
  const [selectedDocument, setSelectedDocument] =
    useState<PickedDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function pilihDokumen() {
    try {
      setLoading(true);
      setMessage("");

      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) {
        setMessage("Pemilihan dokumen dibatalkan.");
        return;
      }

      const file = result.assets[0];

      setSelectedDocument({
        name: file.name,
        size: file.size,
        mimeType: file.mimeType,
        uri: file.uri,
      });

      setMessage("Dokumen berhasil dipilih!");
    } catch (error) {
      console.error("Gagal memilih dokumen:", error);
      setMessage("Terjadi kesalahan saat memilih dokumen.");
    } finally {
      setLoading(false);
    }
  }

  function formatFileSize(size?: number) {
    if (size === undefined) return "Tidak diketahui";
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(2)} KB`;
    }
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dokumen Bengkelin</Text>
        <Text style={styles.subtitle}>
          Pilih dokumen PDF atau gambar dari perangkat.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pilih Dokumen</Text>
        <Text style={styles.description}>
          Tekan tombol di bawah untuk membuka file manager perangkat.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
            loading && styles.buttonDisabled,
          ]}
          onPress={pilihDokumen}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Pilih Dokumen</Text>
          )}
        </Pressable>

        {message !== "" && <Text style={styles.message}>{message}</Text>}
      </View>

      {selectedDocument && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dokumen Terpilih</Text>

          <View style={styles.detail}>
            <Text style={styles.label}>Nama File</Text>
            <Text style={styles.value}>{selectedDocument.name}</Text>
          </View>

          <View style={styles.detail}>
            <Text style={styles.label}>Ukuran File</Text>
            <Text style={styles.value}>
              {formatFileSize(selectedDocument.size)}
            </Text>
          </View>

          <View style={styles.detail}>
            <Text style={styles.label}>Tipe File</Text>
            <Text style={styles.value}>
              {selectedDocument.mimeType ?? "Tidak diketahui"}
            </Text>
          </View>
        </View>
      )}

      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backButtonText}>Kembali</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F3F4F6",
    padding: 20,
  },
  header: {
    marginBottom: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
    marginBottom: 18,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 8,
  },
  description: {
    color: "#6B7280",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },
  button: {
    backgroundColor: "#2563EB",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  message: {
    marginTop: 14,
    color: "#374151",
    fontSize: 13,
  },
  detail: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingVertical: 12,
  },
  label: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 5,
  },
  value: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
  },
  backButton: {
    padding: 14,
    alignItems: "center",
    marginBottom: 20,
  },
  backButtonText: {
    color: "#2563EB",
    fontWeight: "bold",
    fontSize: 15,
  },
});
