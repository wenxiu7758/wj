import {
  countDecodedFiles,
  getCleanScripts,
  getManifestSummary,
  getSpoofCatalog,
} from "@/lib/apk-reader";
import QsonWorkspace from "@/components/QsonWorkspace";

export default function HomePage() {
  const manifest = getManifestSummary();
  const catalog = getSpoofCatalog();
  const scripts = getCleanScripts();
  const stats = countDecodedFiles();

  return (
    <QsonWorkspace
      manifest={manifest}
      catalog={catalog}
      scripts={scripts}
      counts={{
        spoofModules: catalog.length,
        cleanScripts: scripts.length,
        totalDecodedFiles: stats.totalFiles,
        totalDecodedBytes: stats.totalBytes,
      }}
    />
  );
}
