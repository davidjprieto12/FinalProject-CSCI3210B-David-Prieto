import toast from "react-hot-toast";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "../api/auth";
import { useAuth } from "./useAuth";

export const useUpdateAccount = () => {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (user) => {
      updateUser(user);
      toast.success("Account updated");
    },
  });
};

export const useChangePassword = () =>
  useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => toast.success("Password changed"),
  });