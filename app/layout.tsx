import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '产品定位坐标',
  description: '乔布斯式 2×2 象限协作工具',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="font-sans">{children}</body>
    </html>
  );
}
