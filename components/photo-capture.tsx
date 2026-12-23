import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Linking,
    Pressable,
    StyleSheet,
    Text,
    View
} from "react-native";
import { showAlert } from "../services/alert";

interface PhotoCaptureProps {
    value: string | null;
    onChange: (photo: string | null) => void;
}

export default function PhotoCapture({ value, onChange }: PhotoCaptureProps) {
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<CameraView>(null);
    const [cameraOpen, setCameraOpen] = useState(false);
    const [isTaking, setIsTaking] = useState(false);
    const [needsSettings, setNeedsSettings] = useState(false);

    const openCamera = async () => {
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
            showAlert(
                "Camera permission needed",
                "Allow camera access to take a profile photo. If permission is permanently denied, open Settings."
            );
        }
    };

    const takePhoto = async () => {
        if (!cameraRef.current || isTaking) return;

        setIsTaking(true);

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.2,
                base64: true
            });

            if (photo?.base64) {
                onChange(`data:image/jpeg;base64,${photo.base64}`);
            }

            setCameraOpen(false);
        } catch {
            showAlert("Error", "Could not take the photo. Please try again.");
        } finally {
            setIsTaking(false);
        }
    };

    const chooseFromLibrary = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.2,
                base64: true
            });

            if (!result.canceled) {
                const asset = result.assets[0];

                if (asset.base64) {
                    const mimeType = asset.mimeType ?? "image/jpeg";
                    onChange(`data:${mimeType};base64,${asset.base64}`);
                }
            }
        } catch {
            showAlert("Error", "Could not open the photo library.");
        }
    };

    if (cameraOpen) {
        return (
            <View style={styles.container}>
                <Text style={styles.label}>Profile Photo</Text>
                <CameraView ref={cameraRef} style={styles.camera} facing="front" />
                <View style={styles.row}>
                    <Pressable
                        style={[styles.button, styles.primary]}
                        onPress={takePhoto}
                        disabled={isTaking}
                    >
                        {isTaking ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <Text style={styles.primaryText}>Capture</Text>
                        )}
                    </Pressable>
                    <Pressable
                        style={[styles.button, styles.secondary]}
                        onPress={() => setCameraOpen(false)}
                    >
                        <Text style={styles.secondaryText}>Cancel</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Text style={styles.label}>Profile Photo</Text>
            <View style={styles.row}>
                {value ? (
                    <Image source={{ uri: value }} style={styles.preview} />
                ) : (
                    <View style={[styles.preview, styles.placeholder]}>
                        <Text style={styles.placeholderText}>No photo</Text>
                    </View>
                )}
                <View style={styles.column}>
                    <Pressable
                        style={[styles.button, styles.primary]}
                        onPress={openCamera}
                    >
                        <Text style={styles.primaryText}>
                            {value ? "Retake Photo" : "Take Photo"}
                        </Text>
                    </Pressable>
                    <Pressable
                        style={[styles.button, styles.secondary]}
                        onPress={chooseFromLibrary}
                    >
                        <Text style={styles.secondaryText}>Choose from Library</Text>
                    </Pressable>
                    {value && (
                        <Pressable
                            style={[styles.button, styles.secondary]}
                            onPress={() => onChange(null)}
                        >
                            <Text style={styles.secondaryText}>Remove Photo</Text>
                        </Pressable>
                    )}
                    {(needsSettings || permission?.canAskAgain === false) && !permission?.granted && (
                        <Pressable
                            style={[styles.button, styles.settings]}
                            onPress={() => Linking.openSettings()}
                        >
                            <Text style={styles.primaryText}>Open Settings</Text>
                        </Pressable>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { marginBottom: 20 },
    label: {
        fontSize: 13,
        fontWeight: "600",
        color: "#0D1F4E",
        marginBottom: 8
    },
    row: { flexDirection: "row", alignItems: "center", gap: 12 },
    column: { flex: 1, gap: 8 },
    camera: {
        height: 300,
        borderRadius: 12,
        overflow: "hidden",
        marginBottom: 12
    },
    preview: { width: 88, height: 88, borderRadius: 44 },
    placeholder: {
        backgroundColor: "#E2E8F0",
        alignItems: "center",
        justifyContent: "center"
    },
    placeholderText: { fontSize: 11, color: "#64748B" },
    button: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: "center"
    },
    primary: { backgroundColor: "#0D9488" },
    primaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
    secondary: { backgroundColor: "#F0F4F8" },
    secondaryText: { color: "#0D1F4E", fontWeight: "600", fontSize: 12 },
    settings: { backgroundColor: "#475569" }
});
