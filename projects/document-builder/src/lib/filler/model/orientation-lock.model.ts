import { ILockableOrientation } from '../interfaces/lockable-orientation.interface';

/**
 * Turns a phone to landscape for the signing pad where the browser allows it. Locking
 * needs full screen, so `landscape()` enters it and `release()` leaves it again.
 */
export class OrientationLock {
	private enteredFullscreen = false;
	private locked = false;

	constructor(private readonly document: Document) {}

	/** Whether the screen is now locked to landscape. */
	async landscape(): Promise<boolean> {
		const orientation = this.document.defaultView?.screen.orientation;

		if (!orientation || !OrientationLock.isLockable(orientation)) {
			return false;
		}

		try {
			if (!this.document.fullscreenElement) {
				await this.document.documentElement.requestFullscreen();
				this.enteredFullscreen = true;
			}

			await orientation.lock('landscape');
			this.locked = true;

			return true;
		} catch {
			await this.release();

			return false;
		}
	}

	async release(): Promise<void> {
		const orientation = this.document.defaultView?.screen.orientation;

		if (this.locked && orientation && OrientationLock.isLockable(orientation)) {
			orientation.unlock();
		}

		this.locked = false;

		if (this.enteredFullscreen && this.document.fullscreenElement) {
			this.enteredFullscreen = false;
			await this.document.exitFullscreen().catch(() => undefined);
		}
	}

	private static isLockable(
		orientation: ScreenOrientation,
	): orientation is ScreenOrientation & ILockableOrientation {
		return (
			'lock' in orientation &&
			typeof orientation.lock === 'function' &&
			typeof orientation.unlock === 'function'
		);
	}
}
