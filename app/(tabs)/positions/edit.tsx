import { useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text } from "react-native";
import PositionForm from "../../../components/PositionForm";

import { useQuery } from "@tanstack/react-query";
import { getPositionDetail } from "@/apis/position.api";
import { useUpdatePosition } from "@/hooks/usePositionMutations";

export default function EditPositionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const positionId = Number(id);

  const {
    data: response,
    isLoading: isDetailLoading,
    isError,
  } = useQuery({
    queryKey: ["positions", id],
    queryFn: async () => {
      const result = await getPositionDetail(positionId);
      return result.data; 
    },
    enabled: !!id, 
  });

  const position = response;

  const { mutate: updateMutate, isPending: isUpdating } = useUpdatePosition();

  const handleUpdatePosition = async (data: any) => {
    if (position) {
      updateMutate({
        id: positionId,
        data: {
          positionName: data.positionName,
          description: data.description,
          positionStatus: data.positionStatus,
        },
      });
    }
  };

  if (isDetailLoading || isUpdating)
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  
  if (isError) {
    return <Text style={styles.errorText}>Đã xảy ra lỗi khi tải dữ liệu.</Text>;
  }

  if (!position)
    return <Text style={styles.errorText}>Không tìm thấy vị trí.</Text>;

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <PositionForm
        onSubmit={handleUpdatePosition}
        initialValues={{
          positionName: position.positionName,
          description: position.description,
          positionStatus: position.positionStatus,
        }}
        submitButtonText={isUpdating ? "Đang cập nhật..." : "Cập nhật"}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  errorText: { textAlign: "center", marginTop: 50, fontSize: 18, color: "red" },
});