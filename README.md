This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

### 店舗地図の設定

Mapbox Standard の立体建物を表示するには、[Mapbox のアクセストークン管理画面](https://account.mapbox.com/access-tokens/)で公開トークン（`pk.` で始まるもの）を用意し、プロジェクト直下の `.env.local` に設定します。

```dotenv
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=ここに公開トークンを入力
```

設定後は開発サーバーを再起動してください。静的サイトを公開する場合は、ビルド環境にも同じ変数を設定して `npm run build` を実行します。URL 制限を設けているトークンでは、開発用と公開先のオリジンを許可してください。

地図上の「3D」で街並みを立体表示できます。トークンが未設定の場合や WebGL を使えない端末では、国土地理院の平面地図から店舗を選べます。

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
