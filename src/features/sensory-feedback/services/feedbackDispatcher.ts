import * as Haptics from 'expo-haptics';
import { HapticPattern, IFeedbackDispatcher } from '../types';

/**
 * Serwis dyspozytora sprzężenia haptycznego (wibracji)
 * Realizuje unikalne wzorce dotykowe dla niewidomych zgodnie z REQ-FEAT-002
 */
export class FeedbackDispatcher implements IFeedbackDispatcher {
  private isEnabled: boolean = true;

  constructor(enabled: boolean = true) {
    this.isEnabled = enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * T=0 ms: Potwierdzenie dotknięcia ekranu i wyzwolenia migawki
   * Wykorzystuje Impact Medium dla wyraźnego, fizycznego kliku
   */
  public async triggerCaptureHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Bezgłośny fallback dla środowisk bez wsparcia haptyki (np. symulatory)
    }
  }

  /**
   * T_end: Odebranie audiodeskrypcji z serwera AI
   * Wykorzystuje wzorzec sukcesu
   */
  public async triggerSuccessHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Ignorujemy błędy braku sprzętowej haptyki
    }
  }

  /**
   * Ostrzeżenie o zbyt ciemnym kadrze (LOW_LIGHT) lub przeszkodzie o wysokim priorytecie
   * Wykorzystuje wzorzec ostrzegawczy
   */
  public async triggerWarningHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {
      // Ignorujemy błędy braku sprzętowej haptyki
    }
  }

  /**
   * Błąd sieci, timeout (4.0s) lub awaria analizy
   * Wykorzystuje podwójny, mocny wzorzec błędu
   */
  public async triggerErrorHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {
      // Ignorujemy błędy braku sprzętowej haptyki
    }
  }

  /**
   * Dyskretny impuls przy zmianie trybu pracy asystenta (ModeSelector)
   */
  public async triggerSelectionHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.selectionAsync();
    } catch {
      // Ignorujemy błędy braku sprzętowej haptyki
    }
  }

  /**
   * Uniwersalny wyzwalacz wzorca wg typu
   */
  public async triggerPattern(pattern: HapticPattern): Promise<void> {
    switch (pattern) {
      case 'capture':
        return this.triggerCaptureHaptic();
      case 'success':
        return this.triggerSuccessHaptic();
      case 'warning':
        return this.triggerWarningHaptic();
      case 'error':
        return this.triggerErrorHaptic();
      case 'selection':
        return this.triggerSelectionHaptic();
    }
  }
}

export const feedbackDispatcher = new FeedbackDispatcher();

