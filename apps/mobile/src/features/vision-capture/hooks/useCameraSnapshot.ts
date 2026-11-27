import { useRef, useState, useCallback } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CameraCaptureResponse, CaptureOptions } from '../types';
import { frameOptimizerService } from '../services/frameOptimizer.service';

/**
 * Hook zarządzający cyklem życia kamery i żądaniem klatki do pamięci RAM
 */
export function useCameraSnapshot() {
  const cameraRef = useRef<CameraView | null>(null);
  const isCameraReadyRef = useRef<boolean>(false);
  const [isCameraReady, setIsCameraReady] = useState<boolean>(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [isTorchOn, setIsTorchOn] = useState<boolean>(false);

  const onCameraReady = useCallback(() => {
    isCameraReadyRef.current = true;
    setIsCameraReady(true);
  }, []);

  const onMountError = useCallback((error: { message: string }) => {
    console.error('[Camera] Mount error:', error.message);
  }, []);

  const captureFrame = useCallback(
    async (options?: CaptureOptions): Promise<CameraCaptureResponse> => {
      if (!permission?.granted) {
        const result = await requestPermission();
        if (!result.granted) {
          return {
            success: false,
            error: {
              code: 'PERMISSION_DENIED',
              message: 'Brak uprawnień do korzystania z aparatu.',
              userFeedbackPl:
                'Brak uprawnień do korzystania z aparatu. Zezwól na dostęp do kamery w ustawieniach telefonu.',
            },
          };
        }
      }

      if (!cameraRef.current) {
        return {
          success: false,
          error: {
            code: 'CAMERA_NOT_READY',
            message: 'CameraView nie jest jeszcze gotowy.',
            userFeedbackPl: 'Kamera nie jest jeszcze gotowa. Spróbuj ponownie za chwilę.',
          },
        };
      }

      const shouldIlluminate = options?.forceTorch === true;

      setIsCapturing(true);
      if (shouldIlluminate) {
        setIsTorchOn(true);
        // Czas na adaptację ekspozycji sensora i wyostrzenie AF przy włączonej diodzie LED w ciemności
        await new Promise((resolve) => setTimeout(resolve, 750));
      } else {
        // Bufor stabilizacji drżenia dłoni po stuknięciu i wyostrzenia AF
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.95,
          shutterSound: false,
        });

        if (!photo?.uri) {
          return {
            success: false,
            error: {
              code: 'CAPTURE_FAILED',
              message: 'Moduł kamery zwrócił pusty identyfikator URI.',
              userFeedbackPl: 'Nie udało się przechwycić obrazu. Spróbuj ponownie.',
            },
          };
        }

        return await frameOptimizerService.processFrameSnapshot(photo, options);
      } catch (err: unknown) {
        const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        return {
          success: false,
          error: {
            code: 'CAPTURE_FAILED',
            message,
            userFeedbackPl: 'Wystąpił błąd podczas próby wykonania zdjęcia. Spróbuj ponownie.',
          },
        };
      } finally {
        if (shouldIlluminate) {
          setIsTorchOn(false);
        }
        setIsCapturing(false);
      }
    },
    [permission, requestPermission]
  );

  return {
    cameraRef,
    permission,
    requestPermission,
    isCapturing,
    isCameraReady,
    isTorchOn,
    onCameraReady,
    onMountError,
    captureFrame,
  };
}
