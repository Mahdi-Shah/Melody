"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAppStore } from "@/stores/appStore";
import { formatNumber, readFileAsDataURL } from "@/lib/utils";
import { TrackCard } from "@/components/cards/MediaCards";

export default function ArtistPanelPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.getCurrentUser());
  const tracks = useAppStore((s) => s.tracks);
  const albums = useAppStore((s) => s.albums);
  const addTrack = useAppStore((s) => s.addTrack);
  const addAlbum = useAppStore((s) => s.addAlbum);
  const updateTrack = useAppStore((s) => s.updateTrack);
  const deleteTrack = useAppStore((s) => s.deleteTrack);
  const addNotification = useAppStore((s) => s.addNotification);
  const users = useAppStore((s) => s.users);

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("پاپ");
  const [year, setYear] = useState(2026);
  const [lyrics, setLyrics] = useState("");
  const [collaborators, setCollaborators] = useState("");
  const [publishType, setPublishType] = useState<"single" | "album">("single");
  const [albumTitle, setAlbumTitle] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [message, setMessage] = useState("");
  const [editId, setEditId] = useState<string | null>(null);

  const myTracks = useMemo(
    () => tracks.filter((t) => user && t.artistIds.includes(user.id)),
    [tracks, user]
  );

  if (!user) return null;

  if (user.role !== "artist" || user.artistProfile?.status !== "approved") {
    return (
      <div className="rounded-3xl bg-[var(--surface)] p-6">
        <h1 className="text-2xl font-bold">مدیریت آثار</h1>
        <p className="mt-2 text-[var(--muted)]">
          فقط هنرمندان تأییدشده به این بخش دسترسی دارند.
          {user.artistProfile?.status === "pending" && " وضعیت شما: در انتظار تأیید."}
          {user.artistProfile?.status === "rejected" &&
            ` وضعیت شما: رد شده — ${user.artistProfile.rejectionReason || ""}`}
        </p>
        <Button className="mt-4" onClick={() => router.push("/home")}>
          بازگشت
        </Button>
      </div>
    );
  }

  const resetForm = () => {
    setTitle("");
    setGenre("پاپ");
    setYear(2026);
    setLyrics("");
    setCollaborators("");
    setPublishType("single");
    setAlbumTitle("");
    setAudioUrl("");
    setCoverUrl("");
    setEditId(null);
  };

  const onSubmit = () => {
    if (!title.trim() || !audioUrl || !coverUrl) {
      setMessage("عنوان، فایل صوتی و کاور الزامی است.");
      return;
    }

    const collabIds = collaborators
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => users.find((u) => (u.artistProfile?.stageName || u.displayName) === name)?.id)
      .filter(Boolean) as string[];

    const artistIds = Array.from(new Set([user.id, ...collabIds]));

    if (editId) {
      updateTrack(editId, {
        title: title.trim(),
        genre,
        year,
        lyrics: lyrics || undefined,
        audioUrl,
        cover: coverUrl,
        artistIds,
        isSingle: publishType === "single",
      });
      setMessage("اثر ویرایش شد.");
      resetForm();
      return;
    }

    let albumId: string | undefined;
    if (publishType === "album") {
      const album = addAlbum({
        title: albumTitle.trim() || title.trim(),
        artistIds,
        cover: coverUrl,
        year,
        trackIds: [],
        genre,
        earlyAccess: false,
      });
      albumId = album.id;
    }

    const track = addTrack({
      title: title.trim(),
      artistIds,
      albumId,
      cover: coverUrl,
      audioUrl,
      lyrics: lyrics || undefined,
      genre,
      year,
      duration: 180,
      earlyAccess: false,
      isSingle: publishType === "single",
    });

    users
      .filter((u) => u.following.includes(user.id) && u.role === "listener")
      .forEach((follower) => {
        addNotification({
          userId: follower.id,
          title: "اثر جدید",
          body: `${user.artistProfile?.stageName || user.displayName} اثر جدیدی منتشر کرد: ${track.title}`,
          href: "/browse",
        });
      });

    setMessage("اثر منتشر شد.");
    resetForm();
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold">مدیریت آثار</h1>

      <section className="space-y-4 rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="font-semibold">{editId ? "ویرایش اثر" : "انتشار اثر جدید"}</h2>
        <p className="text-xs text-[var(--muted)]">
          برای دمو، فایل‌های صوتی کوچک آپلود کنید (ذخیره در Local Storage). فرمت‌های MP3 / WAV / FLAC پشتیبانی می‌شوند.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="عنوان" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="ژانر" value={genre} onChange={(e) => setGenre(e.target.value)} />
          <Input
            label="سال انتشار"
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
          <Input
            label="هنرمندان همکار (با کاما جدا کنید)"
            value={collaborators}
            onChange={(e) => setCollaborators(e.target.value)}
          />
        </div>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">نوع انتشار</span>
          <select
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
            value={publishType}
            onChange={(e) => setPublishType(e.target.value as "single" | "album")}
          >
            <option value="single">تک‌آهنگ</option>
            <option value="album">آلبوم</option>
          </select>
        </label>
        {publishType === "album" && (
          <Input
            label="نام آلبوم"
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
          />
        )}
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">متن آهنگ</span>
          <textarea
            className="min-h-24 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">فایل صوتی (MP3/WAV/FLAC)</span>
          <input
            type="file"
            accept="audio/mpeg,audio/wav,audio/flac,audio/*"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 2_500_000) {
                setMessage("برای دمو Local Storage، فایل زیر ۲.۵ مگابایت انتخاب کنید.");
                return;
              }
              setAudioUrl(await readFileAsDataURL(file));
            }}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--muted)]">کاور</span>
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setCoverUrl(await readFileAsDataURL(file));
            }}
          />
        </label>
        {message && <p className="text-sm text-[var(--accent)]">{message}</p>}
        <div className="flex gap-2">
          <Button onClick={onSubmit}>{editId ? "ذخیره تغییرات" : "انتشار"}</Button>
          {editId && (
            <Button variant="secondary" onClick={resetForm}>
              انصراف
            </Button>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">آثار من</h2>
        {myTracks.map((track) => {
          const album = track.albumId ? albums.find((a) => a.id === track.albumId) : undefined;
          return (
            <div key={track.id} className="space-y-2 rounded-2xl bg-[var(--surface)] p-3">
              <TrackCard track={track} queue={myTracks} />
              <div className="flex flex-wrap items-center gap-2 px-2 text-sm text-[var(--muted)]">
                <span>
                  {formatNumber(track.listeners)} شنونده · {formatNumber(track.streams)} استریم · درآمد ماک:{" "}
                  {formatNumber(Math.round(track.streams * 12))} تومان
                </span>
                {album && <span>· آلبوم: {album.title}</span>}
              </div>
              <div className="flex gap-2 px-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditId(track.id);
                    setTitle(track.title);
                    setGenre(track.genre);
                    setYear(track.year);
                    setLyrics(track.lyrics || "");
                    setAudioUrl(track.audioUrl);
                    setCoverUrl(track.cover);
                    setPublishType(track.isSingle ? "single" : "album");
                  }}
                >
                  ویرایش
                </Button>
                <Button variant="danger" onClick={() => deleteTrack(track.id)}>
                  حذف
                </Button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
