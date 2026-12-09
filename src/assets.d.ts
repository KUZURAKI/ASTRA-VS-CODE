declare module "*.css";

declare module "*.module.scss" {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}

declare module "*.mp4" {
  const assetUrl: string;
  export default assetUrl;
}

declare module "*.webp" {
  const assetUrl: string;
  export default assetUrl;
}
