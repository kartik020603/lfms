using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting.WindowsServices;
using System.Threading;
using System.Windows.Forms;
using System;
using System.Diagnostics;
using System.IO;

namespace Agent
{
    public class Program
    {
        public static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            // If the user double-clicks the exe, it will run interactively.
            // We use this to install it automatically.
            if (Environment.UserInteractive)
            {
                InstallAndStartService();
                return; // Exit after installation
            }

            // Normal execution when started by Windows Services
            Host.CreateDefaultBuilder(args)
                .UseWindowsService(options =>
                {
                    options.ServiceName = "LaptopFinanceAgent";
                })
                .ConfigureServices((hostContext, services) =>
                {
                    services.AddHostedService<Worker>();
                })
                .Build()
                .Run();
        }

        private static void InstallAndStartService()
        {
            try
            {
                string serviceName = "LaptopFinanceAgent";
                // Using ProgramData makes it hidden from casual users and avoids some strict Program Files permissions
                string targetDir = @"C:\ProgramData\LaptopFinance";
                string targetPath = Path.Combine(targetDir, "Agent.exe");
                
                // For .NET 8 single-file apps, Environment.ProcessPath is better than Assembly.Location
                string currentPath = Environment.ProcessPath;
                
                if (string.IsNullOrEmpty(currentPath)) 
                {
                    MessageBox.Show("Could not determine executable path.", "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                // If running from USB or downloads, copy it to the secure system folder
                if (!currentPath.Equals(targetPath, StringComparison.OrdinalIgnoreCase))
                {
                    if (!Directory.Exists(targetDir))
                    {
                        Directory.CreateDirectory(targetDir);
                    }
                    File.Copy(currentPath, targetPath, true);
                }

                // Create the service (Requests Admin Rights automatically)
                ProcessStartInfo createServiceInfo = new ProcessStartInfo
                {
                    FileName = "sc.exe",
                    Arguments = $"create \"{serviceName}\" binPath= \"{targetPath}\" start= auto",
                    UseShellExecute = true,
                    WindowStyle = ProcessWindowStyle.Hidden,
                    Verb = "runas" // This triggers the UAC Admin prompt
                };
                
                var createProcess = Process.Start(createServiceInfo);
                createProcess.WaitForExit();

                // Start the service
                ProcessStartInfo startServiceInfo = new ProcessStartInfo
                {
                    FileName = "sc.exe",
                    Arguments = $"start \"{serviceName}\"",
                    UseShellExecute = true,
                    WindowStyle = ProcessWindowStyle.Hidden,
                    Verb = "runas"
                };
                
                Process.Start(startServiceInfo);
                
                MessageBox.Show("The Finance Agent has been successfully installed and started!\n\nYou can now assign this device on the web dashboard.", 
                                "Installation Complete", 
                                MessageBoxButtons.OK, 
                                MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Installation Error: " + ex.Message + "\n\nPlease ensure you accept the Administrator prompt.", 
                                "Error", 
                                MessageBoxButtons.OK, 
                                MessageBoxIcon.Error);
            }
        }
    }
}
