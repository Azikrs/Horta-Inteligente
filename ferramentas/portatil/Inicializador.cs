using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

internal static class Inicializador
{
    private const string Executavel = "Horta Inteligente.exe";

    [STAThread]
    private static int Main()
    {
        try
        {
            string versao = Assembly.GetExecutingAssembly().GetCustomAttribute<AssemblyDescriptionAttribute>().Description;
            string pasta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "HortaInteligente", "Portatil", versao);
            string programa = Path.Combine(pasta, Executavel);
            string trava = pasta.Replace(Path.DirectorySeparatorChar, '_').ToUpperInvariant();

            using (var mutex = new Mutex(false, @"Local\" + trava))
            {
                try { mutex.WaitOne(); }
                catch (AbandonedMutexException) { }

                try
                {
                    if (!File.Exists(programa))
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
            MessageBox.Show("Não foi possível abrir a Horta Inteligente.\n\n" + erro.Message,
                "Horta Inteligente", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static void Extrair(string destino)
    {
        string temporario = destino + ".tmp-" + Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(temporario);
        try
        {
            using (Stream dados = Assembly.GetExecutingAssembly().GetManifestResourceStream("Horta.zip"))
            using (var pacote = new ZipArchive(dados, ZipArchiveMode.Read))
                pacote.ExtractToDirectory(temporario);

            if (!File.Exists(Path.Combine(temporario, Executavel)))
                throw new InvalidDataException("O pacote está incompleto. Baixe o arquivo novamente.");

            if (Directory.Exists(destino))
                Directory.Delete(destino, true);
            Directory.Move(temporario, destino);
        }
        finally
        {
            if (Directory.Exists(temporario))
                Directory.Delete(temporario, true);
        }
    }
}
