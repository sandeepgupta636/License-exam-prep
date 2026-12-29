export type AdminFormState = {
  kind: "idle" | "success" | "error";
  message: string;
};

export const initialAdminFormState: AdminFormState = {
  kind: "idle",
  message: "",
};
