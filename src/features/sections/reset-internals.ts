export type LoadFn = <T = unknown>(key: string, fallback?: T) => T;
export type SaveFn = (key: string, value: unknown) => void;
export type RemoveFn = (key: string) => void;
export function reader(load?: LoadFn) {
	return load || (<T>(_: string, fallback: T) => fallback);
}
export function writer(save?: SaveFn) {
	return save || (() => {});
}
