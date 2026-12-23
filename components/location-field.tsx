import * as Location from "expo-location";
import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View
} from "react-native";
import { showAlert } from "../services/alert";

export interface LocationValue {
    label: string;
    latitude: number;
    longitude: number;
}

interface LocationFieldProps {
    value: LocationValue | null;
    onChange: (location: LocationValue | null) => void;
}

export default function LocationField({ value, onChange }: LocationFieldProps) {
    const [permission, requestPermission] = Location.useForegroundPermissions();
    const [isLoading, setIsLoading] = useState(false);

    const detectLocation = async () => {
        let granted = permission?.granted ?? false;

        if (!granted) {
            const result = await requestPermission();
            granted = result.granted;
        }

        if (!granted) {
            showAlert(
                "Location permission needed",
                "Allow location access in your device settings to detect your city."
            );
            return;
        }

        setIsLoading(true);

        try {
            const position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced
            });

            const { latitude, longitude } = position.coords;
            let label = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;

            try {
                const [place] = await Location.reverseGeocodeAsync({
                    latitude,
                    longitude
                });

                const city = place?.city ?? place?.subregion ?? place?.region;

                if (city) {
                    label = place.country ? `${city}, ${place.country}` : city;
                }
            } catch {
                label = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
            }

            onChange({ label, latitude, longitude });
        } catch {
            showAlert("Error", "Could not get your location. Is location turned on?");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.label}>Location</Text>
            <View style={styles.row}>
                <Pressable
                    style={styles.button}
                    onPress={detectLocation}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <Text style={styles.buttonText}>Use My Location</Text>
                    )}
                </Pressable>
                <Text style={[styles.value, !value && styles.empty]}>
                    {value?.label ?? "Not set"}
                </Text>
            </View>
            {value && (
                <Pressable style={styles.clearButton} onPress={() => onChange(null)}>
                    <Text style={styles.clearText}>Clear Location</Text>
                </Pressable>
            )}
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
    button: {
        backgroundColor: "#0D9488",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 140,
        alignItems: "center"
    },
    buttonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
    value: { flex: 1, fontSize: 14, color: "#0D1F4E" },
    empty: { color: "#94A3B8" },
    clearButton: { alignSelf: "flex-start", marginTop: 8 },
    clearText: { color: "#64748B", fontSize: 12 }
});
