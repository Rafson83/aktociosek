"use client";

import React, { useId } from "react";

interface AutoCiosekLogoProps {
  variant?: "light" | "dark";
  iconOnly?: boolean;
  className?: string;
}

export default function AutoCiosekLogo({
  variant = "light",
  iconOnly = false,
  className = "h-12 w-auto",
}: AutoCiosekLogoProps) {
  const uid = useId().replace(/:/g, "");

  const isDark = variant === "dark";
  const autoTextFill = isDark ? `url(#${uid}-silver)` : "#181c24";
  const subTextFill = isDark ? "#cbd5e1" : "#4b5563";
  const wrenchStroke = isDark ? "#0f131a" : "#374151";
  const carOutline = isDark ? "#0b0e13" : "#1f2937";
  const silverGearStroke = isDark ? "#1e293b" : "#64748b";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={iconOnly ? "0 0 185 124" : "0 0 495 124"}
      className={className}
      role="img"
      aria-label="Auto Ciosek – Serwis Samochodowy"
    >
      <defs>
        {/* Champagne Gold / Warm Amber matching site theme (#f0c869 -> #c8963e -> #b06214) */}
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0c869" />
          <stop offset="48%" stopColor="#d4932a" />
          <stop offset="100%" stopColor="#b06214" />
        </linearGradient>

        {/* Deep Automotive Crimson Red for the sports car silhouette */}
        <linearGradient id={`${uid}-red`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#dc2626" />
          <stop offset="55%" stopColor="#b91c1c" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>

        {/* Brushed Metallic Steel for the Wrench & Inner Gear */}
        <linearGradient id={`${uid}-steel`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>

        {/* Bright Metallic Silver for dark-mode AUTO text */}
        <linearGradient id={`${uid}-silver`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>

        {/* Glass Window Gradient */}
        <linearGradient id={`${uid}-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {/* ================================================================= */}
      {/* EMBLEM: CAR + WRENCH + PRECISION GEARS (TRANSPARENT BACKGROUND)   */}
      {/* ================================================================= */}
      <g transform="translate(2, 2)">
        {/* Top Speed Streaks (Gold/Amber) */}
        <path
          d="M18 42 L46 34 L40 40 L22 44 Z M28 30 L54 24 L48 30 L32 33 Z"
          fill={`url(#${uid}-gold)`}
        />

        {/* Top Outer Precision Gear Arc */}
        <path
          d="M44 43
             L48 35 L55 37 L60 28 L67 31 L73 23 L80 27 L87 20 L93 26 L101 22 L105 29 L114 27 L115 35 L123 36 L122 44
             L113 44 A36 36 0 0 0 53 45 Z"
          fill={`url(#${uid}-gold)`}
          stroke={isDark ? "#0b0e13" : "#945118"}
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Top Inner Steel Crescent Ring */}
        <path
          d="M54 46 A33 33 0 0 1 116 45 L106 47 A24 24 0 0 0 64 47 Z"
          fill={`url(#${uid}-steel)`}
          stroke={silverGearStroke}
          strokeWidth="1.2"
        />

        {/* Bottom Crimson Gear Arc under Rear Wheel */}
        <path
          d="M20 96
             L26 101 L24 107 L32 108 L33 114 L41 112 L45 117 L52 113 L58 117 L64 111 L71 113 L74 105 L81 104 L82 96
             L70 95 A26 26 0 0 1 28 94 Z"
          fill={`url(#${uid}-red)`}
          stroke={carOutline}
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Bottom Silver Swoosh Accent */}
        <path
          d="M12 88 L26 91 A22 22 0 0 0 62 96 L56 102 A29 29 0 0 1 18 93 Z"
          fill={`url(#${uid}-steel)`}
          stroke={silverGearStroke}
          strokeWidth="1"
        />

        {/* Lower Speed Streak */}
        <path d="M64 95 L108 95 L100 99 L68 99 Z" fill={`url(#${uid}-red)`} />

        {/* Red Sporty Car Body Silhouette */}
        <path
          d="M16 62
             L24 58
             C38 55 56 46 80 46
             C102 46 118 52 132 61
             C146 62 162 66 173 74
             C176 77 177 82 174 88
             L160 88
             C160 76 150 67 137 67
             C124 67 115 75 114 86
             L66 86
             C66 72 55 62 42 62
             C29 62 20 71 19 85
             L14 83
             L13 70 Z"
          fill={`url(#${uid}-red)`}
          stroke={carOutline}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Car Sleek Side Window */}
        <path
          d="M66 53 C82 51 102 52 116 61 L72 62 Z"
          fill={`url(#${uid}-glass)`}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        {/* Side Body Dynamic Crease Highlight */}
        <path
          d="M28 65 C54 67 88 68 124 66"
          fill="none"
          stroke="#fca5a5"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Sharp Headlight Detail */}
        <path d="M159 71 L170 76 L163 77 Z" fill="#fef3c7" />

        {/* Metallic Silver Combination Wrench (Concentric Ring at 42,79 + Open Jaw at 136,79) */}
        <g>
          <path
            d="M54.65 73
               A14 14 0 1 0 54.65 85
               L116 85
               C120 91 128 94 137 92
               C144 90 149 86 151 83
               L136 83
               L131 79
               L136 75
               L151 75
               C149 71 144 67 137 66
               C128 64 120 67 116 73
               Z"
            fill={`url(#${uid}-steel)`}
            stroke={wrenchStroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Recessed Wrench Shaft Groove */}
          <rect
            x="63"
            y="76.5"
            width="47"
            height="5"
            rx="2.5"
            fill={isDark ? "#475569" : "#94a3b8"}
            stroke={wrenchStroke}
            strokeWidth="0.8"
          />

          {/* 12-Point Box-End Ring Cutout (Rear Wheel Center) */}
          <circle
            cx="42"
            cy="79"
            r="7.8"
            fill={isDark ? "#0f131c" : "#ffffff"}
            stroke={wrenchStroke}
            strokeWidth="2"
          />
          <circle
            cx="42"
            cy="79"
            r="5.6"
            fill="none"
            stroke={wrenchStroke}
            strokeWidth="1.4"
            strokeDasharray="2.2 1.8"
          />
        </g>
      </g>

      {/* ================================================================= */}
      {/* TYPOGRAPHY: HIGH-CONTRAST SCALABLE VECTOR WORDMARK                */}
      {/* ================================================================= */}
      {!iconOnly && (
        <g transform="translate(192, 0)">
          {/* Main Brand Name: AUTO (Dark Charcoal / Silver) + CIOSEK (Gold-Amber) */}
          <text
            x="0"
            y="72"
            fontFamily="Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="45"
            letterSpacing="-0.5"
          >
            <tspan fill={autoTextFill}>AUTO </tspan>
            <tspan fill={`url(#${uid}-gold)`}>CIOSEK</tspan>
          </text>

          {/* Subtle Decorative Accent Line */}
          <rect
            x="2"
            y="81"
            width="286"
            height="2.5"
            rx="1.25"
            fill={`url(#${uid}-gold)`}
            opacity="0.75"
          />

          {/* Subtitle: SERWIS SAMOCHODOWY - crisp & legible at every screen size */}
          <text
            x="2"
            y="104"
            fontFamily="Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif"
            fontWeight="800"
            fontSize="17"
            letterSpacing="3.8"
            fill={subTextFill}
          >
            SERWIS SAMOCHODOWY
          </text>
        </g>
      )}
    </svg>
  );
}
