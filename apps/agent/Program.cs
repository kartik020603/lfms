using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting.WindowsServices;
using System.Threading;
using System.Windows.Forms;
using System;
using System.Diagnostics;
using System.IO;
using Microsoft.Win32;

namespace Agent
{
    public class Program
    {
        public static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            string targetDir = @"C:\ProgramData\LaptopFinance";
            string targetPath = Path.Combine(targetDir, "Agent.exe");
            string currentPath = Environment.ProcessPath ?? "";

            // If we are NOT running from the installed directory, act as the Installer
            if (!currentPath.Equals(targetPath, StringComparison.OrdinalIgnoreCase))
            {
                InstallAndStartService(currentPath, targetPath, targetDir);
                return; // Exit after installation
            }

            // Normal execution when started automatically from Registry (or launched after install)
            Host.CreateDefaultBuilder(args)
                .ConfigureServices((hostContext, services) =>
                {
                    services.AddHostedService<Worker>();
                })
                .Build()
                .Run();
        }

        private static void InstallAndStartService(string currentPath, string targetPath, string targetDir)
        {
            try
            {
                string serviceName = "LaptopFinanceAgent";

                // Clean up old Windows Service or Process before copying (to prevent file lock errors)
                try { Process.Start(new ProcessStartInfo { FileName = "sc.exe", Arguments = $"stop \"{serviceName}\"", WindowStyle = ProcessWindowStyle.Hidden, Verb = "runas" })?.WaitForExit(); } catch {}
                try { Process.Start(new ProcessStartInfo { FileName = "sc.exe", Arguments = $"delete \"{serviceName}\"", WindowStyle = ProcessWindowStyle.Hidden, Verb = "runas" })?.WaitForExit(); } catch {}
                try { foreach (var process in Process.GetProcessesByName("Agent")) { if (process.MainModule?.FileName.Equals(targetPath, StringComparison.OrdinalIgnoreCase) == true) process.Kill(); } } catch {}

                // Copy it to the secure system folder
                if (!Directory.Exists(targetDir))
                {
                    Directory.CreateDirectory(targetDir);
                }
                File.Copy(currentPath, targetPath, true);

                // Add to Registry Startup so it runs when user logs in (Session 1 Interactive)
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run", true))
                {
                    key.SetValue(serviceName, $"\"{targetPath}\"");
                }

                // Start the new interactive process right now
                ProcessStartInfo startInfo = new ProcessStartInfo
                {
                    FileName = targetPath,
                    UseShellExecute = true,
                    WindowStyle = ProcessWindowStyle.Hidden
                };
                Process.Start(startInfo);
                
                MessageBox.Show("The Finance Agent has been successfully installed!\n\nYou can now assign this device on the web dashboard.", 
                                "Installation Complete", 
                                MessageBoxButtons.OK, 
                                MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Installation Error: " + ex.Message, 
                                "Error", 
                                MessageBoxButtons.OK, 
                                MessageBoxIcon.Error);
            }
        }
    }
}
