import { createImageMulterConfig } from "./createImageMulterConfig"

export const profileImageMulterConfig = createImageMulterConfig({
  resize: {
    width: 300,
    height: 300,
  },
})
