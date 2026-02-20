# compress-images

## Contents

- [한국어](#korean)
- [English](#english)

<a id="korean"></a>

`sharp` 기반의 로컬 이미지 일괄 처리 스크립트 모음입니다.  
`./original` 폴더의 이미지를 읽어 목적에 맞게 변환/압축한 뒤, 스크립트별 출력 폴더에 저장합니다.

## 요구사항

- Node.js 18 이상 권장
- npm

## 설치

```bash
npm install
```

## 기본 사용법

1. 처리할 이미지를 `original` 폴더에 넣습니다.
2. 원하는 스크립트를 실행합니다.
3. 결과물을 출력 폴더에서 확인합니다.

예시:

```bash
node convert-to-avif.js
```

## 스크립트 목록

### 1) AVIF 변환

- 파일: `convert-to-avif.js`
- 입력: `./original`
- 출력: `./avif`
- 설명: 이미지를 AVIF로 변환
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node convert-to-avif.js
node convert-to-avif.js 60
node convert-to-avif.js 60 6
```

- 인자:
- `quality`(1~100, 기본 60)
- `effort`(0~9, 기본 6)

### 2) 흑백 2톤(#000/#fff) 변환

- 파일: `bw-000-fff.js`
- 입력: `./original`
- 출력: `./bw_000_fff`
- 설명: 이미지를 순수 흑/백 2색 PNG로 변환
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node bw-000-fff.js
```

### 3) 흑백 PNG 용량 목표 압축 (기본 30KB)

- 파일: `compress-to-30kb-bw-png.js`
- 입력: `./original`
- 출력: `./compressed`
- 설명: 임계값(threshold)과 리사이즈를 조합해 목표 용량 이하 PNG를 시도
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`

```bash
node compress-to-30kb-bw-png.js
node compress-to-30kb-bw-png.js 25000
```

- 인자:
- `targetBytes`(기본 `30 * 1024`)

### 4) 컬러 PNG 용량 목표 압축 (기본 60KB)

- 파일: `compress-to-60kb-color-png.js`
- 입력: `./original`
- 출력: `./compressed`
- 설명: 팔레트 색상 수/리사이즈를 조절해 컬러를 유지하며 목표 용량을 맞춤
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`

```bash
node compress-to-60kb-color-png.js
node compress-to-60kb-color-png.js 61440
node compress-to-60kb-color-png.js 61440 1200
```

- 인자:
- `targetBytes`(기본 `60 * 1024`)
- `targetWidth`(선택, 픽셀)

### 5) 흰 배경 제거 (투명화)

- 파일: `remove-white-bg.js`
- 입력: `./original`
- 출력: `./bg_removed`
- 설명: 흰색에 가까운 배경을 투명 처리하여 PNG로 저장
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node remove-white-bg.js
node remove-white-bg.js 240
```

- 인자:
- `threshold`(0~255, 기본 240, 높을수록 더 많은 밝은 영역 제거)

### 6) PNG 가로 1024 리사이즈

- 파일: `resize-png-1024.js`
- 입력: `./original`
- 출력: `./resize_1024`
- 설명: PNG 파일을 가로 1024px 기준으로 리사이즈 후 PNG 저장
- 지원 확장자: `.png`

```bash
node resize-png-1024.js
```

### 7) 검은 선 부드럽게 처리

- 파일: `soften-black-lines.js`
- 입력: `./original`
- 출력: `./soft_black_lines`
- 설명: 검은 선 마스크를 블러 처리해 흰 배경 위 선을 부드럽게 표현
- 지원 확장자: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node soften-black-lines.js
node soften-black-lines.js 80 1.0
```

- 인자:
- `blackThreshold`(0~255, 기본 40)
- `blurSigma`(0 이상, 기본 0.6)

## 폴더 구조

```text
.
├─ original/            # 원본 입력 이미지
├─ avif/                # AVIF 변환 결과
├─ bw_000_fff/          # 흑백 2톤 결과
├─ compressed/          # 용량 목표 압축 결과
├─ bg_removed/          # 배경 제거 결과
├─ resize_1024/         # 1024 리사이즈 결과
├─ soft_black_lines/    # 검은 선 부드럽게 처리 결과
└─ *.js                 # 처리 스크립트
```

## 참고

- 입력 폴더(`original`)가 없거나 파일이 없으면 스크립트가 종료됩니다.
- 목표 용량을 정확히 맞추지 못하는 경우에도, 각 스크립트는 가능한 최소 용량 결과를 저장하도록 구현되어 있습니다.

---

<a id="english"></a>

## English

### Overview

This repository contains local batch image-processing scripts powered by `sharp`.  
Each script reads files from `./original` and writes processed output to its own folder.

### Requirements

- Node.js 18+ (recommended)
- npm

### Install

```bash
npm install
```

### Quick Start

1. Put source images into `original/`.
2. Run the script you need.
3. Check the output folder.

Example:

```bash
node convert-to-avif.js
```

### Scripts

1) AVIF conversion  
File: `convert-to-avif.js`  
Input: `./original`  
Output: `./avif`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node convert-to-avif.js
node convert-to-avif.js 60
node convert-to-avif.js 60 6
```

Args:
- `quality` (1-100, default: 60)
- `effort` (0-9, default: 6)

2) Strict black/white (#000/#fff) PNG  
File: `bw-000-fff.js`  
Input: `./original`  
Output: `./bw_000_fff`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node bw-000-fff.js
```

3) B/W PNG target-size compression (default 30KB)  
File: `compress-to-30kb-bw-png.js`  
Input: `./original`  
Output: `./compressed`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`

```bash
node compress-to-30kb-bw-png.js
node compress-to-30kb-bw-png.js 25000
```

Args:
- `targetBytes` (default: `30 * 1024`)

4) Color PNG target-size compression (default 60KB)  
File: `compress-to-60kb-color-png.js`  
Input: `./original`  
Output: `./compressed`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`

```bash
node compress-to-60kb-color-png.js
node compress-to-60kb-color-png.js 61440
node compress-to-60kb-color-png.js 61440 1200
```

Args:
- `targetBytes` (default: `60 * 1024`)
- `targetWidth` (optional, px)

5) Remove near-white background (transparent PNG)  
File: `remove-white-bg.js`  
Input: `./original`  
Output: `./bg_removed`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node remove-white-bg.js
node remove-white-bg.js 240
```

Args:
- `threshold` (0-255, default: 240)

6) Resize PNG width to 1024  
File: `resize-png-1024.js`  
Input: `./original`  
Output: `./resize_1024`  
Ext: `.png`

```bash
node resize-png-1024.js
```

7) Soften black lines  
File: `soften-black-lines.js`  
Input: `./original`  
Output: `./soft_black_lines`  
Ext: `.png`, `.jpg`, `.jpeg`, `.webp`, `.avif`

```bash
node soften-black-lines.js
node soften-black-lines.js 80 1.0
```

Args:
- `blackThreshold` (0-255, default: 40)
- `blurSigma` (>= 0, default: 0.6)

### Output Folders

```text
original/         source images
avif/             AVIF outputs
bw_000_fff/       strict black/white PNG outputs
compressed/       target-size PNG outputs
bg_removed/       background-removed outputs
resize_1024/      width-1024 PNG outputs
soft_black_lines/ softened-line outputs
```

### Notes

- Scripts exit if `original/` does not exist or contains no valid input files.
- If a target size cannot be reached, scripts still save the smallest result they produced.
