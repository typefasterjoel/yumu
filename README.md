# Yumu / Unofficial YouTube Music Application

[![Release](https://github.com/typefasterjoel/yumu/actions/workflows/release.yml/badge.svg)](https://github.com/typefasterjoel/yumu/actions/workflows/release.yml)

This is an electron app wrapper for YouTube music that helps deal with some missing features from the web application currently online.

## Current Features

- **Audio Output Select** - This will allow you to select a different audio output for the program
- **Discord Presence** - Display what you're currently listening to to your Discord
- **Yumu UI (alpha)** - An optional interface of Yumu's own, built on top of YouTube Music: Home, Library, search, a queue panel and player controls. It's off by default and can be turned on in Settings. Some features are still missing, and switching it off returns you to the regular YouTube Music page.

## macOS

The macOS build isn't signed with an Apple Developer certificate, so Gatekeeper will warn the first time you open it. Open System Settings → Privacy & Security and choose **Open Anyway**. If macOS says the app is damaged instead, run this once and open it again:

```bash
xattr -cr /Applications/Yumu.app
```

## Linux

By default, Yumu uses MPRIS so media keys and panel/lockscreen Now Playing controls work out of the box.

Because Linux desktop environments route MPRIS media keys to whichever player was active last, playing a video in a browser tab can take them over. To make hardware media keys always control Yumu instead:

1. Unbind **Play/Pause**, **Next**, and **Previous** from your desktop environment's built-in **Media Controller** (for example, in KDE **System Settings → Keyboard → Shortcuts → Media Controller**).
2. Open Yumu's **Settings** and turn on **Dedicated Media Keys → Always capture media keys**, then confirm the desktop shortcut prompt.

Yumu keeps MPRIS active alongside dedicated media keys so lockscreen and panel Now Playing controls continue working.

## For Development

If you wish you contribute to the development of this application, you can pull the repo and install it on your machine by running `pnpm install` to run use the command `pnpm dev`.

## Project Setup

### Install

```bash
$ pnpm install
```

### Development

```bash
$ pnpm dev
```

### Build

```bash
# For windows
$ pnpm build:win

# For macOS
$ pnpm build:mac

# For Linux
$ pnpm build:linux
```
