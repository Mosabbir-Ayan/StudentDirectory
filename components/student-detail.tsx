import {
    Alert,
    Linking,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";

import { useEffect, useState } from "react";

import { useStudents } from "../context/students-context";
import { Student } from "../data/students";
import { showAlert } from "../services/alert";
import { api } from "../services/api";

interface StudentDetailProps {
    student: Student;
}

export default function StudentDetail({ student }: StudentDetailProps) {

    const { dispatch } = useStudents();

    const [isRefreshing, setIsRefreshing] = useState(false);
    const [refreshFailed, setRefreshFailed] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [bioDraft, setBioDraft] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;

        setIsRefreshing(true);
        setRefreshFailed(false);

        api.get<Student>(`/students/${student.id}`)
            .then(({ data }) => {
                if (!cancelled) {
                    dispatch({
                        type: "UPDATE_STUDENT",
                        payload: data,
                    });
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setRefreshFailed(true);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsRefreshing(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [student.id, dispatch]);

    const startEditing = () => {
        setBioDraft(student.bio);
        setIsEditing(true);
    };

    const cancelEditing = () => {
        setIsEditing(false);
    };

    const saveBio = async () => {
        setIsSaving(true);

        try {
            const { data } = await api.patch<Student>(
                `/students/${student.id}`,
                { bio: bioDraft.trim() }
            );

            dispatch({
                type: "UPDATE_STUDENT",
                payload: data,
            });

            setIsEditing(false);

        } catch {
            showAlert(
                "Error",
                "Could not save bio. Is the server running?"
            );
        } finally {
            setIsSaving(false);
        }
    };

    const removeStudent = async () => {
        try {
            await api.delete(`/students/${student.id}`);

            dispatch({
                type: "REMOVE_STUDENT",
                payload: student.id,
            });

        } catch {
            showAlert(
                "Error",
                "Could not remove student. Is the server running?"
            );
        }
    };

    const handleRemove = () => {
        const message = `Remove ${student.name} from the directory?`;

        if (Platform.OS === "web") {
            if (window.confirm(message)) {
                removeStudent();
            }
            return;
        }

        Alert.alert("Remove Student", message, [
            {
                text: "Cancel",
                style: "cancel",
            },
            {
                text: "Remove",
                style: "destructive",
                onPress: removeStudent,
            },
        ]);
    };

    const openInMaps = async () => {
        if (
            typeof student.latitude !== "number" ||
            typeof student.longitude !== "number"
        ) {
            return;
        }

        const url = `https://www.google.com/maps/search/?api=1&query=${student.latitude},${student.longitude}`;

        try {
            await Linking.openURL(url);
        } catch {
            showAlert("Error", "Could not open Maps.");
        }
    };

    const hasCoordinates =
        typeof student.latitude === "number" &&
        typeof student.longitude === "number";

    return (
        <View style={styles.card}>

            <Text style={styles.name}>{student.name}</Text>

            <Text style={styles.department}>
                {student.department}
            </Text>

            {student.location ? (
                <Text style={styles.location}>
                    📍 {student.location}
                </Text>
            ) : null}

            <Text style={styles.idBadge}>
                ID: {student.studentId}
            </Text>

            {hasCoordinates && (
                <Pressable
                    style={styles.mapsButton}
                    onPress={openInMaps}
                >
                    <Text style={styles.mapsButtonText}>
                        Open in Maps
                    </Text>
                </Pressable>
            )}

            <View style={styles.divider} />

            {isRefreshing && (
                <Text style={styles.statusText}>
                    Refreshing from server...
                </Text>
            )}

            {refreshFailed && (
                <Text style={[styles.statusText, styles.statusError]}>
                    Could not refresh. Showing saved data.
                </Text>
            )}

            <View style={styles.labelRow}>
                <Text style={styles.sectionLabel}>
                    About
                </Text>

                {!isEditing && (
                    <Pressable onPress={startEditing}>
                        <Text style={styles.editLink}>
                            Edit Bio
                        </Text>
                    </Pressable>
                )}
            </View>

            {isEditing ? (
                <View style={styles.editBox}>

                    <TextInput
                        style={styles.bioInput}
                        value={bioDraft}
                        onChangeText={setBioDraft}
                        multiline
                        autoFocus
                        placeholder="Write your bio..."
                        placeholderTextColor="#94A3B8"
                    />

                    <View style={styles.editActions}>

                        <Pressable
                            style={styles.cancelButton}
                            onPress={cancelEditing}
                            disabled={isSaving}
                        >
                            <Text style={styles.cancelText}>
                                Cancel
                            </Text>
                        </Pressable>

                        <Pressable
                            style={[
                                styles.saveButton,
                                (isSaving || bioDraft.trim().length === 0) &&
                                    styles.saveButtonDisabled,
                            ]}
                            onPress={saveBio}
                            disabled={isSaving || bioDraft.trim().length === 0}
                        >
                            <Text style={styles.saveText}>
                                {isSaving ? "Saving..." : "Save"}
                            </Text>
                        </Pressable>

                    </View>
                </View>
            ) : (
                <Text style={styles.bio}>
                    {student.bio}
                </Text>
            )}

            <Text style={styles.sectionLabel}>
                Skills
            </Text>

            <View style={styles.skillsRow}>
                {student.skills.map((skill, index) => (
                    <View key={index} style={styles.skillBadge}>
                        <Text style={styles.skillText}>
                            {skill}
                        </Text>
                    </View>
                ))}
            </View>

            <Pressable
                style={styles.removeButton}
                onPress={handleRemove}
            >
                <Text style={styles.removeText}>
                    Remove from Directory
                </Text>
            </Pressable>

        </View>
    );
}

const styles = StyleSheet.create({

    card: {
        margin: 12,
        padding: 20,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },

    name: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#0D1F4E",
        marginBottom: 2,
    },

    department: {
        fontSize: 13,
        color: "#0D9488",
        marginBottom: 6,
    },

    location: {
        fontSize: 13,
        color: "#64748B",
        marginTop: 4,
        marginBottom: 8,
    },

    idBadge: {
        fontSize: 11,
        color: "#0D9488",
        backgroundColor: "#E1F5EE",
        alignSelf: "flex-start",
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 20,
        overflow: "hidden",
        marginBottom: 14,
    },

    mapsButton: {
        backgroundColor: "#E1F5EE",
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 8,
        alignSelf: "flex-start",
        marginBottom: 14,
    },

    mapsButtonText: {
        color: "#0D9488",
        fontSize: 13,
        fontWeight: "700",
    },

    divider: {
        height: 1,
        backgroundColor: "#F1F5F9",
        marginBottom: 14,
    },

    sectionLabel: {
        fontSize: 11,
        fontWeight: "700",
        color: "#94A3B8",
        textTransform: "uppercase",
        letterSpacing: 1,
        marginBottom: 6,
    },

    statusText: {
        fontSize: 11,
        color: "#94A3B8",
        marginBottom: 8,
    },

    statusError: {
        color: "#EF4444",
    },

    labelRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    editLink: {
        fontSize: 12,
        fontWeight: "600",
        color: "#0D9488",
        marginBottom: 6,
    },

    editBox: {
        marginBottom: 14,
    },

    bioInput: {
        minHeight: 80,
        borderWidth: 1,
        borderColor: "#CBD5E1",
        borderRadius: 8,
        padding: 10,
        fontSize: 13,
        color: "#1E293B",
        textAlignVertical: "top",
        backgroundColor: "#F8FAFC",
    },

    editActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
        marginTop: 8,
    },

    cancelButton: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#CBD5E1",
    },

    cancelText: {
        fontSize: 13,
        color: "#64748B",
        fontWeight: "600",
    },

    saveButton: {
        paddingVertical: 8,
        paddingHorizontal: 18,
        borderRadius: 8,
        backgroundColor: "#0D9488",
    },

    saveButtonDisabled: {
        backgroundColor: "#CBD5E1",
    },

    saveText: {
        fontSize: 13,
        color: "#FFFFFF",
        fontWeight: "700",
    },

    bio: {
        fontSize: 13,
        color: "#64748B",
        lineHeight: 20,
        marginBottom: 14,
    },

    skillsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },

    skillBadge: {
        backgroundColor: "#EFF6FF",
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: "#BFDBFE",
    },

    skillText: {
        fontSize: 12,
        color: "#1D4ED8",
        fontWeight: "500",
    },

    removeButton: {
        marginTop: 16,
        paddingVertical: 10,
        alignItems: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#EF4444",
    },

    removeText: {
        color: "#EF4444",
        fontSize: 13,
        fontWeight: "600",
    },

});