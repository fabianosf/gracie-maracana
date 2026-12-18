// Reduz fotos grandes do celular antes do envio (lado maior de 1600 px, JPEG).
export async function reduzir(arquivo, maximo = 1600) {
  try {
    const bmp = await createImageBitmap(arquivo, {
      imageOrientation: "from-image",
    });
    const escala = Math.min(1, maximo / Math.max(bmp.width, bmp.height));
    if (escala === 1 && arquivo.size < 1.5 * 1024 * 1024) {
      bmp.close();
      return arquivo;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise((ok) =>
      canvas.toBlob(ok, "image/jpeg", 0.85),
    );
    return blob
      ? new File([blob], arquivo.name.replace(/\.\w+$/, "") + ".jpg", {
          type: "image/jpeg",
        })
      : arquivo;
  } catch {
    return arquivo;
  }
}
