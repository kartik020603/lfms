using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System;
using System.Net.Http;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;
using System.Management;
using System.Windows.Forms;

namespace Agent
{
    public class Worker : BackgroundService
    {
        private readonly ILogger<Worker> _logger;
        private readonly HttpClient _httpClient;
        private readonly string _apiEndpoint = "https://lfms-api.vercel.app/api/devices/heartbeat";
        private RestrictionForm _restrictionForm;
        private Thread _uiThread;

        public Worker(ILogger<Worker> logger)
        {
            _logger = logger;
            _httpClient = new HttpClient();
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Agent Worker running at: {time}", DateTimeOffset.Now);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    string serialNumber = GetDeviceSerialNumber();
                    string version = "1.0.0";

                    var payload = new
                    {
                        serialNumber = serialNumber,
                        version = version,
                        status = "ONLINE"
                    };

                    string jsonPayload = JsonConvert.SerializeObject(payload);
                    var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");

                    var response = await _httpClient.PostAsync(_apiEndpoint, content, stoppingToken);
                    if (response.IsSuccessStatusCode)
                    {
                        string responseString = await response.Content.ReadAsStringAsync(stoppingToken);
                        dynamic data = JsonConvert.DeserializeObject(responseString);
                        string serverStatus = data?.status;

                        if (serverStatus == "RESTRICTED")
                        {
                            ShowRestrictionWindow();
                        }
                        else if (serverStatus == "UNINSTALL")
                        {
                            SelfDestruct();
                            return; // Stop the background worker completely
                        }
                        else
                        {
                            HideRestrictionWindow();
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError("Error in heartbeat: {Message}", ex.Message);
                }

                // Heartbeat every 60 seconds
                await Task.Delay(60000, stoppingToken);
            }
        }

        private string GetDeviceSerialNumber()
        {
            try
            {
                ManagementObjectSearcher searcher = new ManagementObjectSearcher("SELECT SerialNumber FROM Win32_BIOS");
                foreach (ManagementObject obj in searcher.Get())
                {
                    return obj["SerialNumber"]?.ToString() ?? "UNKNOWN_SERIAL";
                }
            }
            catch (Exception ex)
            {
                _logger.LogError("Failed to get serial number: {Message}", ex.Message);
            }
            return "DEFAULT_SERIAL_" + Environment.MachineName;
        }

        private void ShowRestrictionWindow()
        {
            if (_uiThread == null || !_uiThread.IsAlive)
            {
                _uiThread = new Thread(() =>
                {
                    _restrictionForm = new RestrictionForm();
                    Application.Run(_restrictionForm);
                });
                _uiThread.SetApartmentState(ApartmentState.STA);
                _uiThread.Start();
            }
        }

        private void HideRestrictionWindow()
        {
            if (_restrictionForm != null && _restrictionForm.InvokeRequired)
            {
                _restrictionForm.Invoke(new Action(() => 
                {
                    _restrictionForm.Close();
                    _restrictionForm = null;
                }));
            }
        }

        private void SelfDestruct()
        {
            try
            {
                _logger.LogInformation("Self-destruct sequence initiated.");

                // 1. Remove from Registry Startup
                using (var key = Microsoft.Win32.Registry.CurrentUser.OpenSubKey("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run", true))
                {
                    if (key != null)
                    {
                        key.DeleteValue("LaptopFinanceAgent", false);
                    }
                }

                // 2. Launch a hidden CMD process that waits 3 seconds and then deletes this executable
                string currentExe = Environment.ProcessPath ?? "";
                if (!string.IsNullOrEmpty(currentExe))
                {
                    System.Diagnostics.ProcessStartInfo cmd = new System.Diagnostics.ProcessStartInfo
                    {
                        FileName = "cmd.exe",
                        Arguments = $"/c ping 127.0.0.1 -n 3 > nul & del /F /Q \"{currentExe}\"",
                        WindowStyle = System.Diagnostics.ProcessWindowStyle.Hidden,
                        CreateNoWindow = true
                    };
                    System.Diagnostics.Process.Start(cmd);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError("Self-destruct failed: {Message}", ex.Message);
            }
            finally
            {
                Environment.Exit(0);
            }
        }
    }
}
