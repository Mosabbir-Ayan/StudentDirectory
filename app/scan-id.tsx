import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
    Linking,
    Pressable,
    StyleSheet,
    Text,
    View
} from "react-native";
import { useStudents } from "../context/students-context";

const STUDENT_ID_PATTERN = /^\d{2}-\d{5}-\d$/;

export default function ScanIdScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [cameraOpen, setCameraOpen] = useState(false);
    const [needsSettings, setNeedsSettings] = useState(false);
    const [message, setMessage] = useState("Scan the QR code containing your Student ID.");
    const hasScanned = useRef(false);
    const { setScannedStudentId } = useStudents();

    const startScanning = async () => {
        if (permission?.granted) {
            setCameraOpen(true);
            return;
        }

        const result = await requestPermission();

        if (result.granted) {
            setNeedsSettings(false);
            setCameraOpen(true);
        } else {
            setNeedsSettings(!result.canAskAgain);
            setMessage("Camera permission is required to scan the Student ID.");
        }
    };

    const handleBarcodeScanned = ({ data }: { data: string }) => {
        if (hasScanned.current) return;

        const scannedValue = data.trim();

        if (!STUDENT_ID_PATTERN.test(scannedValue)) {
            setMessage("Invalid QR code. Use the format 22-12345-1 and try again.");
            return;
        }

        hasScanned.current = true;
        setScannedStudentId(scannedValue);
        router.back();
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>Scan Student ID</Text>
            <Text style={styles.message}>{message}</Text>

            {cameraOpen ? (
                <>
                    <CameraView
                        style={styles.camera}
                        facing="back"
                        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                        onBarcodeScanned={handleBarcodeScanned}
                    />
                    <Pressable
                        style={styles.secondaryButton}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.secondaryText}>Cancel</Text>
                    </Pressable>
                </>
            ) : (
                <>
                    <Pressable style={styles.button} onPress={startScanning}>
                        <Text style={styles.buttonText}>Start Scanner</Text>
                    </Pressable>
                    {needsSettings && (
                        <Pressable
                            style={styles.settingsButton}
                            onPress={() => Linking.openSettings()}
                        >
                            <Text style={styles.buttonText}>Open Settings</Text>
                        </Pressable>
                    )}
                    <Pressable
                        style={styles.secondaryButton}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.secondaryText}>Back to Form</Text>
                    </Pressable>
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#FFFFFF",
        padding: 20,
        justifyContent: "center"
    },
    heading: {
        color: "#0D1F4E",
        fontSize: 22,
        fontWeight: "800",
        marginBottom: 10
    },
    message: {
        color: "#64748B",
        fontSize: 14,
        marginBottom: 20
    },
    camera: {
        width: "100%",
        height: 420,
        borderRadius: 14,
        overflow: "hidden",
        marginBottom: 16
    },
    button: {
        backgroundColor: "#0D9488",
        borderRadius: 10,
        padding: 14,
        alignItems: "center",
        marginBottom: 10
    },
    settingsButton: {
        backgroundColor: "#475569",
        borderRadius: 10,
        padding: 14,
        alignItems: "center",
        marginBottom: 10
    },
    buttonText: { color: "#FFFFFF", fontWeight: "700" },
    secondaryButton: {
        backgroundColor: "#F0F4F8",
        borderRadius: 10,
        padding: 14,
        alignItems: "center",
        marginTop: 8
    },
    secondaryText: { color: "#0D1F4E", fontWeight: "700" }
});
