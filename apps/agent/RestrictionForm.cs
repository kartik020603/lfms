using System;
using System.Drawing;
using System.Windows.Forms;

namespace Agent
{
    public class RestrictionForm : Form
    {
        public RestrictionForm()
        {
            InitializeComponent();
        }

        private void InitializeComponent()
        {
            this.SuspendLayout();
            
            // Basic Window Setup
            this.FormBorderStyle = FormBorderStyle.None;
            this.WindowState = FormWindowState.Maximized;
            this.TopMost = true;
            this.BackColor = Color.FromArgb(20, 20, 20); // Dark background
            this.ShowInTaskbar = false;
            
            // Prevent Alt+Tab or closing easily
            this.KeyPreview = true;
            this.FormClosing += (s, e) => {
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true; // Prevent closing via Alt+F4
                }
            };

            // Main Label
            Label lblMain = new Label();
            lblMain.Text = "DEVICE RESTRICTED";
            lblMain.Font = new Font("Arial", 48, FontStyle.Bold);
            lblMain.ForeColor = Color.Red;
            lblMain.AutoSize = true;
            lblMain.Location = new Point(100, 200); // We would normally center this
            this.Controls.Add(lblMain);

            // Sub Label
            Label lblSub = new Label();
            lblSub.Text = "Your device has been restricted due to an overdue payment.\nPlease contact your dealer to process the payment and restore access.";
            lblSub.Font = new Font("Arial", 24, FontStyle.Regular);
            lblSub.ForeColor = Color.White;
            lblSub.AutoSize = true;
            lblSub.Location = new Point(100, 300);
            this.Controls.Add(lblSub);

            this.ResumeLayout(false);
        }

        // Keep it on top even if other windows try to steal focus
        protected override void OnDeactivate(EventArgs e)
        {
            base.OnDeactivate(e);
            this.Activate();
        }
    }
}
