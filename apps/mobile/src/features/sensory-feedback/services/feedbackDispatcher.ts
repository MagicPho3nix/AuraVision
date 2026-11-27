import * as Haptics from 'expo-haptics';
import { HapticPattern, IFeedbackDispatcher } from '../types';

/**
 * Dyspozytor sygnałów wibracyjnych dopasowanych do stanów aplikacji.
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

  public async triggerCaptureHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {}
  }

  public async triggerSuccessHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
  }

  public async triggerWarningHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {}
  }

  public async triggerErrorHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } catch {}
  }

  public async triggerSelectionHaptic(): Promise<void> {
    if (!this.isEnabled) return;
    try {
      await Haptics.selectionAsync();
    } catch {}
  }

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

