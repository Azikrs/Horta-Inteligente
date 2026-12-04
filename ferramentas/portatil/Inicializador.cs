using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Éden")]
[assembly: AssemblyProduct("Éden")]

internal static class Inicializador
{
    private const string Executavel = "Éden.exe";
    private static readonly string[] ArquivosEssenciais = {
        Executavel,
        "icudtl.dat",
        "resources.pak",
        @"resources\app.asar",
        @"resources\app.asar.unpacked\node_modules\@serialport\bindings-cpp\prebuilds\win32-x64\@serialport+bindings-cpp.node"
    };

    [STAThread]
    private static int Main()
    {
        try
        {
            // O .NET Framework requer estes switches para extrair caminhos longos.
            AppContext.SetSwitch("Switch.System.IO.UseLegacyPathHandling", false);
            AppContext.SetSwitch("Switch.System.IO.BlockLongPaths", false);

            string versao = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyDescriptionAttribute>().Description;
            string pasta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Eden", "Portatil", versao);
            string programa = Path.Combine(pasta, Executavel);
            string trava = pasta.Replace(Path.DirectorySeparatorChar, '_').ToUpperInvariant();

            using (var mutex = new Mutex(false, @"Local\" + trava))
            {
                try { mutex.WaitOne(); }
                catch (AbandonedMutexException) { }

                try
                {
                    if (!PacoteCompleto(pasta))
                        Extrair(pasta);
                }
                finally { mutex.ReleaseMutex(); }
            }

            Process.Start(new ProcessStartInfo(programa)
            {
                WorkingDirectory = pasta,
                UseShellExecute = false
            });
            return 0;
        }
        catch (Exception erro)
        {
            MessageBox.Show("Não foi possível abrir o Éden.\n\n" + erro.Message,
                "Éden", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static bool PacoteCompleto(string pasta)
    {
        foreach (string arquivo in ArquivosEssenciais)
            if (!File.Exists(CaminhoEstendido(Path.Combine(pasta, arquivo)))) return false;
        return true;
    }

    private static string CaminhoEstendido(string caminho)
    {
        if (caminho.StartsWith(@"\\", StringComparison.Ordinal))
            return @"\\?\UNC\" + caminho.Substring(2);
        return @"\\?\" + caminho;
    }

    private static void Extrair(string destino)
    {
        string temporario = destino + ".tmp-" + Guid.NewGuid().ToString("N");
        string raiz = Path.GetFullPath(temporario) + Path.DirectorySeparatorChar;
        string temporarioEstendido = CaminhoEstendido(temporario);
        string destinoEstendido = CaminhoEstendido(destino);
        Directory.CreateDirectory(temporarioEstendido);
        try
        {
            using (Stream dados = Assembly.GetExecutingAssembly().GetManifestResourceStream("Eden.zip"))
            using (var pacote = new ZipArchive(dados, ZipArchiveMode.Read))
            {
                foreach (ZipArchiveEntry entrada in pacote.Entries)
                {
                    // Valida o caminho antes do prefixo, que desativa a normalizacao do Windows.
                    string caminho = Path.GetFullPath(Path.Combine(raiz, entrada.FullName));
                    if (!caminho.StartsWith(raiz, StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("O pacote contém um caminho fora da pasta de extração.");

                    if (entrada.Name.Length == 0)
                    {
                        if (entrada.Length != 0)
                            throw new InvalidDataException("O pacote contém um diretório inválido.");
                        Directory.CreateDirectory(CaminhoEstendido(caminho));
                    }
                    else
                    {
                        Directory.CreateDirectory(CaminhoEstendido(Path.GetDirectoryName(caminho)));
                        entrada.ExtractToFile(CaminhoEstendido(caminho));
                    }
                }
            }

            if (!PacoteCompleto(temporario))
                throw new InvalidDataException("O pacote está incompleto. Baixe o arquivo novamente.");

            if (Directory.Exists(destinoEstendido))
                Directory.Delete(destinoEstendido, true);
            Directory.Move(temporarioEstendido, destinoEstendido);
        }
        finally
        {
            if (Directory.Exists(temporarioEstendido))
                Directory.Delete(temporarioEstendido, true);
        }
    }
}
