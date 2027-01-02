using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/admin/autonews")]
    [AdminAuthorize]
    public class AutoNewsController : ControllerBase
    {
        private readonly IAutoNewsService _autoNewsService;

        public AutoNewsController(IAutoNewsService autoNewsService)
        {
            _autoNewsService = autoNewsService;
        }

        [HttpGet("status")]
        public async Task<IActionResult> GetStatus()
        {
            return Ok(await _autoNewsService.GetStatusAsync());
        }

        [HttpGet("runs")]
        public async Task<IActionResult> GetRuns([FromQuery] int limit = 20)
        {
            return Ok(await _autoNewsService.GetRecentRunsAsync(limit));
        }

        [HttpGet("records")]
        public async Task<IActionResult> GetRecords(
            [FromQuery] string? status = null,
            [FromQuery] string? category = null,
            [FromQuery] string? search = null,
            [FromQuery] int limit = 50)
        {
            return Ok(await _autoNewsService.GetRecordsAsync(status, category, search, limit));
        }

        [HttpGet("clusters")]
        public async Task<IActionResult> GetClusters([FromQuery] int hours = 72, [FromQuery] int limit = 25)
        {
            return Ok(await _autoNewsService.GetEventClustersAsync(hours, limit));
        }

        [HttpPost("run")]
        public async Task<IActionResult> TriggerRun([FromQuery] bool? dryRun = null, CancellationToken ct = default)
        {
            var log = await _autoNewsService.RunCollectionCycleAsync("Manual", dryRun, ct);
            return Ok(log);
        }

        [HttpDelete("dry-run-history")]
        public async Task<IActionResult> ClearDryRunHistory()
        {
            var (deletedRuns, deletedRecords) = await _autoNewsService.ClearDryRunHistoryAsync();
            return Ok(new
            {
                success = true,
                deletedRuns,
                deletedRecords,
                message = deletedRuns > 0
                    ? $"Cleared {deletedRuns} dry-run log(s) and {deletedRecords} preview record(s)."
                    : "No dry-run history found to clear."
            });
        }

        [HttpPut("config")]
        public IActionResult UpdateConfig([FromBody] AutoNewsConfig config)
        {
            if (config == null)
            {
                return BadRequest(new { error = "Configuration payload is required." });
            }

            var updated = _autoNewsService.UpdateConfig(config);
            return Ok(new
            {
                success = true,
                config = updated,
                message = updated.Enabled
                    ? $"AutoNews enabled ({(updated.DryRunMode ? "Dry-Run" : "Live Sync")}, every {updated.RefreshIntervalHours}h)."
                    : "AutoNews scheduler paused."
            });
        }
    }
}
