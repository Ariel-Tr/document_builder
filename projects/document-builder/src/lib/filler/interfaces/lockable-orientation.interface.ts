/** Screen orientation locking, which browsers offer in full screen only. */
export interface ILockableOrientation {
	lock(orientation: 'landscape'): Promise<void>;
	unlock(): void;
}
