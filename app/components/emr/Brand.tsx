/* eslint-disable @next/next/no-img-element */
export const Mark = ({ size = 26 }: { size?: number }) => <img src="/practmd-symbol.png" alt="" width={size} height={size} style={{ width: size, height: size, objectFit: "contain" }} />;
export const Wordmark = ({ height = 26 }: { height?: number }) => <span className="inline-flex rounded-md dark:bg-white dark:px-2 dark:py-1"><img src="/logo.png" alt="PractMD" style={{ height, width: "auto" }} /></span>;
