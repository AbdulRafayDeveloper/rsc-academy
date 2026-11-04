"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui";

const loading = () => <Skeleton className="h-[220px] w-full" />;

export const RevenueArea = dynamic(() => import("./charts").then((m) => m.RevenueArea), { ssr: false, loading });
export const MultiLine = dynamic(() => import("./charts").then((m) => m.MultiLine), { ssr: false, loading });
export const SimpleBars = dynamic(() => import("./charts").then((m) => m.SimpleBars), { ssr: false, loading });
