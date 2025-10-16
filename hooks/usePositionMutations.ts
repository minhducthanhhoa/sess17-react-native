import {
  deletePositionById,
  updatePositionById,
  updatePositionStatus,
} from "@/apis/position.api";
import { UpdatePosition, Position, PositionStatus } from "@/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Alert } from "react-native";
import { useRouter } from "expo-router";

const POSITIONS_QUERY_KEY = ["positions"];

// 1. Hook Xóa Vị trí
export const useDeletePosition = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deletePositionById(id),
    onSuccess: (data) => {
      Alert.alert("Thành công", data?.message || "Xóa vị trí thành công!");
      // Vô hiệu hóa cache danh sách để tải lại
      queryClient.invalidateQueries({ queryKey: POSITIONS_QUERY_KEY });
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : "Đã xảy ra lỗi khi xóa.";
      Alert.alert("Cảnh báo", message);
    },
  });
};

// 2. Hook Cập nhật Vị trí (cho màn hình Chỉnh sửa)
type UpdatePositionParams = {
  id: number;
  data: UpdatePosition;
};

export const useUpdatePosition = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: ({ id, data }: UpdatePositionParams) =>
      updatePositionById(data, id),
    onSuccess: (data, variables) => {
      Alert.alert("Thành công", data?.message || "Cập nhật vị trí thành công!");
      
      // Vô hiệu hóa cache danh sách và cache chi tiết
      queryClient.invalidateQueries({ queryKey: POSITIONS_QUERY_KEY });
      queryClient.invalidateQueries({
        queryKey: [...POSITIONS_QUERY_KEY, variables.id.toString()],
      });

      // Chuyển trang (ví dụ: về danh sách)
      if (router.canGoBack()) {
        router.back();
      }
    },
    onError: (error) => {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : "Đã xảy ra lỗi khi cập nhật.";
      Alert.alert("Cảnh báo", message);
    },
  });
};

// 3. Hook Chuyển đổi Trạng thái
type ToggleStatusParams = {
  id: number;
  newStatus: PositionStatus;
};

export const useTogglePositionStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, newStatus }: ToggleStatusParams) =>
      updatePositionStatus(id, newStatus),
    onMutate: async ({ id, newStatus }) => {
      // Hủy bỏ các refetch đang chờ xử lý cho query danh sách
      await queryClient.cancelQueries({ queryKey: POSITIONS_QUERY_KEY });

      // Lưu trữ giá trị cũ
      const previousPositions = queryClient.getQueryData<Position[]>(
        POSITIONS_QUERY_KEY
      );

      // Tối ưu giao diện (Optimistic Update)
      queryClient.setQueryData<Position[]>(POSITIONS_QUERY_KEY, (old) => {
        return old?.map((p) =>
          p.id === id ? { ...p, positionStatus: newStatus } : p
        );
      });

      return { previousPositions };
    },
    onError: (err, { id }, context) => {
      // Hoàn lại dữ liệu cũ nếu lỗi
      Alert.alert("Lỗi", "Không thể cập nhật trạng thái.");
      if (context?.previousPositions) {
        queryClient.setQueryData(POSITIONS_QUERY_KEY, context.previousPositions);
      }
    },
    onSettled: () => {
      // Đảm bảo refetch để đồng bộ với server
      queryClient.invalidateQueries({ queryKey: POSITIONS_QUERY_KEY });
    },
  });
};