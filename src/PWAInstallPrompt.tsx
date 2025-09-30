/** @jsxRuntime classic */
import * as React from "react";
import { Fab, Tooltip, Zoom } from "@mui/material";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>; // non-standard
};

export default function PWAInstallPrompt() {
  const [deferred, setDeferred] = React.useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [visible, setVisible] = React.useState(false);
  const [isSafariLike, setIsSafariLike] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = navigator.userAgent;
    const isiOS = /iPad|iPhone|iPod/.test(ua);
    // Safari detection: includes Safari but not Chrome/Chromium/Android
    const isSafari = /Safari/.test(ua) && !/Chrom(e|ium)/.test(ua) && !/Android/.test(ua);
    setIsIOS(isiOS);
    setIsSafariLike(isSafari);

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    }

    function onAppInstalled() {
      setVisible(false);
      setDeferred(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt as EventListener);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        onBeforeInstallPrompt as EventListener
      );
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const onClick = React.useCallback(async () => {
    // Safari (iOS/macOS) does not support beforeinstallprompt. Show instructions.
    if (isSafariLike && !deferred) {
      if (isIOS) {
        window.alert(
          "Để cài đặt ứng dụng: mở menu Chia sẻ (biểu tượng ô vuông có mũi tên), chọn 'Add to Home Screen' (Thêm vào MH chính)."
        );
      } else {
        window.alert(
          "Để cài đặt ứng dụng trên Safari: vào menu 'File' → 'Add to Dock' hoặc dùng nút Chia sẻ → 'Add to Dock'."
        );
      }
      return;
    }
    if (!deferred) return;
    setVisible(false);
    try {
      await deferred.prompt();
      await deferred.userChoice.catch(() => undefined);
    } finally {
      setDeferred(null);
    }
  }, [deferred, isSafariLike, isIOS]);

  // On Safari-like browsers, always show the button when app is PWA-capable
  if (!visible && !isSafariLike) return null;

  return (
    <Tooltip title="Cài đặt ứng dụng" placement="left" TransitionComponent={Zoom}>
      <Fab
        color="primary"
        aria-label="install"
        onClick={onClick}
        sx={{
          position: "fixed",
          right: 16,
          bottom: 16,
          zIndex: (theme) => theme.zIndex.snackbar + 1,
        }}
      >
        <InstallMobileIcon />
      </Fab>
    </Tooltip>
  );
}


