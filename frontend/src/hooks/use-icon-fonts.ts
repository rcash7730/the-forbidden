import { useFonts } from "expo-font";

export const useIconFonts = (): readonly [boolean, Error | null] =>
  useFonts({
    ionicons: require("../../assets/fonts/Ionicons.ttf"),
  });
