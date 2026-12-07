// Placeholder so the live URL and deploy pipeline exist. The real Worker replaces this.
export default {
  async fetch() {
    return new Response("Baca Kuat sedang dibina. Kembali sebentar lagi.\nBaca Kuat is being built. Check back soon.", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
